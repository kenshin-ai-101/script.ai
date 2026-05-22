package main

import (
	"log"
	"net/http"
	"os"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true,"service":"laper-backend"}`))
	})
	mux.HandleFunc("GET /", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		_, _ = w.Write([]byte("Laper-backend (Go) — implement Gin + Supabase REST here.\n"))
	})

	addr := os.Getenv("LAPER_BACKEND_ADDR")
	if addr == "" {
		addr = ":8080"
	}
	log.Printf("laper-backend listening on %s", addr)
	log.Fatal(http.ListenAndServe(addr, mux))
}
