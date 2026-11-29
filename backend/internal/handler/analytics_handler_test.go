package handler

import "testing"

func TestParseUserAgentSummary(t *testing.T) {
	tests := []struct {
		ua         string
		wantDevice string
		wantBrows  string
		wantOS     string
		wantBot    bool
	}{
		{
			ua:         "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
			wantDevice: "desktop",
			wantBrows:  "Google Chrome",
			wantOS:     "Windows",
			wantBot:    false,
		},
		{
			ua:         "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
			wantDevice: "mobile",
			wantBrows:  "Google Chrome",
			wantOS:     "Android",
			wantBot:    false,
		},
		{
			ua:         "Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
			wantDevice: "tablet",
			wantBrows:  "Safari",
			wantOS:     "iOS",
			wantBot:    false,
		},
		{
			ua:         "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
			wantDevice: "desktop",
			wantBrows:  "Bot",
			wantOS:     "Bot",
			wantBot:    true,
		},
	}

	for _, tc := range tests {
		dev, br, osName, isBot := parseUserAgentSummary(tc.ua)
		if dev != tc.wantDevice || br != tc.wantBrows || osName != tc.wantOS || isBot != tc.wantBot {
			t.Errorf("parseUserAgentSummary(%q) = (%s, %s, %s, %v), want (%s, %s, %s, %v)",
				tc.ua, dev, br, osName, isBot, tc.wantDevice, tc.wantBrows, tc.wantOS, tc.wantBot)
		}
	}
}

func TestExtractReferrerDomain(t *testing.T) {
	if got := extractReferrerDomain("", "pmb.staici.ac.id"); got != "Direct / Ketik Langsung" {
		t.Errorf("empty referrer got %q", got)
	}
	if got := extractReferrerDomain("https://www.google.com/search?q=pmb+staici", "pmb.staici.ac.id"); got != "google.com" {
		t.Errorf("google referrer got %q", got)
	}
	if got := extractReferrerDomain("https://pmb.staici.ac.id/login", "pmb.staici.ac.id"); got != "Direct / Ketik Langsung" {
		t.Errorf("self referrer got %q", got)
	}
}
