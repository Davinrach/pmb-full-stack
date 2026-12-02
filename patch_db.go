package main

import (
	"fmt"
	"os"
	"strings"
)

func main() {
	path := "backend/internal/database/database.go"
	data, err := os.ReadFile(path)
	if err != nil {
		panic(err)
	}

	content := string(data)
	oldCode := `	var dsn string
	if cfg.DBPassword == "" {
		dsn = fmt.Sprintf("%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
			cfg.DBUser, cfg.DBHost, cfg.DBPort, cfg.DBName)
	} else {
		dsn = fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
			cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort, cfg.DBName)
	}`

	newCode := `	var dsn string
	if cfg.DatabaseURL != "" {
		dsn = cfg.DatabaseURL
	} else {
		params := "charset=utf8mb4&parseTime=True&loc=Local"
		if cfg.DBParams != "" {
			params += "&" + strings.TrimPrefix(cfg.DBParams, "&")
		} else if cfg.DBPort == "4000" || strings.Contains(cfg.DBHost, "tidbcloud.com") {
			params += "&tls=true"
		}

		if cfg.DBPassword == "" {
			dsn = fmt.Sprintf("%s@tcp(%s:%s)/%s?%s",
				cfg.DBUser, cfg.DBHost, cfg.DBPort, cfg.DBName, params)
		} else {
			dsn = fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?%s",
				cfg.DBUser, cfg.DBPassword, cfg.DBHost, cfg.DBPort, cfg.DBName, params)
		}
	}`

	// normalize CRLF in both
	oldNorm := strings.ReplaceAll(oldCode, "\r\n", "\n")
	contentNorm := strings.ReplaceAll(content, "\r\n", "\n")

	if !strings.Contains(contentNorm, oldNorm) {
		fmt.Println("Error: oldCode not found in content!")
		os.Exit(1)
	}

	replaced := strings.Replace(contentNorm, oldNorm, strings.ReplaceAll(newCode, "\r\n", "\n"), 1)
	err = os.WriteFile(path, []byte(replaced), 0644)
	if err != nil {
		panic(err)
	}
	fmt.Println("Successfully patched database.go!")
}

