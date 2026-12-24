package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
)

const defaultEnvFile = ".env"

func run(ctx context.Context, envFile string) error {
	cfg, err := LoadConfig(envFile)
	if err != nil {
		return fmt.Errorf("config error: %w", err)
	}
	logger := newLogger(cfg.LogLevel)
	srv := newHTTPServer(cfg, newRouter(cfg, logger))

	errCh := make(chan error, 1)
	go func() {
		logger.Info("server_starting",
			"service", cfg.ServiceName,
			"environment", cfg.Environment,
			"addr", cfg.Addr(),
			"cassandra_configured", cfg.CassandraConfigured(),
			"astra_configured", cfg.AstraConfigured(),
			"redis_configured", cfg.RedisURL != "",
		)
		if listenErr := srv.ListenAndServe(); listenErr != nil && !errors.Is(listenErr, http.ErrServerClosed) {
			errCh <- listenErr
		}
		close(errCh)
	}()

	select {
	case serveErr := <-errCh:
		return fmt.Errorf("server failed: %w", serveErr)
	case <-ctx.Done():
		logger.Info("server_shutting_down", "timeout", cfg.ShutdownTimeout.String())
		shutdownCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
		defer cancel()
		if err := srv.Shutdown(shutdownCtx); err != nil {
			return fmt.Errorf("graceful shutdown failed: %w", err)
		}
		logger.Info("server_stopped")
		return nil
	}
}

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	if err := run(ctx, defaultEnvFile); err != nil {
		slog.New(slog.NewJSONHandler(os.Stderr, nil)).Error("fatal_error", "error", err.Error())
		os.Exit(1)
	}
}
