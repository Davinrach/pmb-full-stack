package handler

import (
	"net/http"
	"net/url"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"

	"pmb-staici-backend/internal/database"
	"pmb-staici-backend/internal/model"
	"pmb-staici-backend/internal/response"

	"github.com/gin-gonic/gin"
)

type AnalyticsHandler struct{}

func NewAnalyticsHandler() *AnalyticsHandler {
	return &AnalyticsHandler{}
}

type trackVisitRequest struct {
	VisitorID string `json:"visitor_id"`
	Path      string `json:"path"`
	PageTitle string `json:"page_title"`
	Referrer  string `json:"referrer"`
}

func getWIBLocation() *time.Location {
	return time.FixedZone("WIB", 7*60*60)
}

func parseUserAgentSummary(ua string) (deviceType, browser, osName string, isCrawler bool) {
	lower := strings.ToLower(ua)

	for _, sig := range []string{"googlebot", "bingbot", "yandexbot", "baiduspider", "duckduckbot", "slurp", "uptimerobot"} {
		if strings.Contains(lower, sig) {
			return "desktop", "Bot", "Bot", true
		}
	}

	switch {
	case strings.Contains(lower, "ipad") || strings.Contains(lower, "tablet") || (strings.Contains(lower, "android") && !strings.Contains(lower, "mobile")):
		deviceType = "tablet"
	case strings.Contains(lower, "mobi") || strings.Contains(lower, "iphone") || strings.Contains(lower, "android"):
		deviceType = "mobile"
	default:
		deviceType = "desktop"
	}

	switch {
	case strings.Contains(lower, "edg/") || strings.Contains(lower, "edge/"):
		browser = "Microsoft Edge"
	case strings.Contains(lower, "opr/") || strings.Contains(lower, "opera"):
		browser = "Opera"
	case strings.Contains(lower, "firefox/") || strings.Contains(lower, "fxios"):
		browser = "Mozilla Firefox"
	case strings.Contains(lower, "chrome/") || strings.Contains(lower, "crios"):
		browser = "Google Chrome"
	case strings.Contains(lower, "safari/"):
		browser = "Safari"
	default:
		browser = "Lainnya"
	}

	switch {
	case strings.Contains(lower, "android"):
		osName = "Android"
	case strings.Contains(lower, "iphone") || strings.Contains(lower, "ipad") || strings.Contains(lower, "ios"):
		osName = "iOS"
	case strings.Contains(lower, "windows"):
		osName = "Windows"
	case strings.Contains(lower, "mac os") || strings.Contains(lower, "macintosh"):
		osName = "macOS"
	case strings.Contains(lower, "linux"):
		osName = "Linux"
	default:
		osName = "Lainnya"
	}

	return deviceType, browser, osName, false
}

func extractReferrerDomain(rawReferrer, currentHost string) string {
	trimmed := strings.TrimSpace(rawReferrer)
	if trimmed == "" {
		return "Direct / Ketik Langsung"
	}
	parsed, err := url.Parse(trimmed)
	if err != nil || parsed.Host == "" {
		return "Direct / Ketik Langsung"
	}
	host := strings.ToLower(strings.TrimPrefix(parsed.Host, "www."))
	cleanCurrent := strings.ToLower(strings.TrimPrefix(strings.Split(currentHost, ":")[0], "www."))
	hostWithoutPort := strings.Split(host, ":")[0]
	if hostWithoutPort == "" || hostWithoutPort == cleanCurrent {
		return "Direct / Ketik Langsung"
	}
	if len(hostWithoutPort) > 120 {
		hostWithoutPort = hostWithoutPort[:120]
	}
	return hostWithoutPort
}

func truncateString(val string, maxLen int) string {
	val = strings.TrimSpace(val)
	if len(val) <= maxLen {
		return val
	}
	return val[:maxLen]
}

// TrackVisit records an anonymized public/student portal page visit without storing PII.
func (h *AnalyticsHandler) TrackVisit(c *gin.Context) {
	var req trackVisitRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Payload analitik tidak valid", err.Error())
		return
	}

	path := strings.TrimSpace(req.Path)
	if path == "" || !strings.HasPrefix(path, "/") {
		response.BadRequest(c, "Path halaman tidak valid", "Path harus diawali '/'")
		return
	}

	// Exclude internal admin routes from public visitor telemetry
	if strings.HasPrefix(path, "/admincms") || strings.HasPrefix(path, "/loginadmin") {
		response.Success(c, http.StatusOK, "Halaman internal admin dikecualikan", gin.H{"recorded": false})
		return
	}

	deviceType, browser, osName, isCrawler := parseUserAgentSummary(c.GetHeader("User-Agent"))
	if isCrawler {
		response.Success(c, http.StatusOK, "Bot tidak dicatat", gin.H{"recorded": false})
		return
	}

	visitorID := truncateString(req.VisitorID, 64)
	if visitorID == "" {
		visitorID = "anon-" + strconv.FormatInt(time.Now().UnixNano(), 36)
	}

	path = truncateString(path, 255)
	pageTitle := truncateString(req.PageTitle, 255)
	rawRef := truncateString(req.Referrer, 255)
	refDomain := extractReferrerDomain(rawRef, c.Request.Host)

	// Deduplicate rapid duplicate mounts (e.g., StrictMode double render or quick reload within 10s)
	var recentCount int64
	dedupCutoff := time.Now().Add(-10 * time.Second)
	database.DB.Model(&model.VisitorLog{}).
		Where("visitor_id = ? AND path = ? AND visited_at >= ?", visitorID, path, dedupCutoff).
		Count(&recentCount)
	if recentCount > 0 {
		response.Success(c, http.StatusOK, "Kunjungan terdeduplikasi", gin.H{"recorded": false, "deduplicated": true})
		return
	}

	entry := model.VisitorLog{
		VisitorID:      visitorID,
		Path:           path,
		PageTitle:      pageTitle,
		Referrer:       rawRef,
		ReferrerDomain: refDomain,
		DeviceType:     deviceType,
		Browser:        browser,
		OS:             osName,
		VisitedAt:      time.Now(),
	}

	if err := database.DB.Create(&entry).Error; err != nil {
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Kunjungan tercatat", gin.H{"recorded": true})
}

// GetAnalyticsSummary returns visitor analytics metrics & GA4 integration status for Admin CMS.
func (h *AnalyticsHandler) GetAnalyticsSummary(c *gin.Context) {
	days := 14
	if rawDays := strings.TrimSpace(c.Query("days")); rawDays != "" {
		if parsed, err := strconv.Atoi(rawDays); err == nil {
			switch parsed {
			case 7, 14, 30, 90:
				days = parsed
			}
		}
	}

	wib := getWIBLocation()
	nowWIB := time.Now().In(wib)
	todayStartWIB := time.Date(nowWIB.Year(), nowWIB.Month(), nowWIB.Day(), 0, 0, 0, 0, wib)
	periodStartWIB := todayStartWIB.AddDate(0, 0, -(days - 1))

	var totalVisits int64
	var uniqueVisitors int64
	var activeNow int64

	database.DB.Model(&model.VisitorLog{}).Count(&totalVisits)
	database.DB.Model(&model.VisitorLog{}).Distinct("visitor_id").Count(&uniqueVisitors)
	database.DB.Model(&model.VisitorLog{}).
		Where("visited_at >= ?", time.Now().Add(-15*time.Minute)).
		Distinct("visitor_id").
		Count(&activeNow)

	var periodLogs []model.VisitorLog
	database.DB.Where("visited_at >= ?", periodStartWIB).Order("visited_at desc").Find(&periodLogs)

	todayDateKey := todayStartWIB.Format("2006-01-02")

	// Prepare ordered daily map
	type dayBucket struct {
		Date    string
		Label   string
		Visits  int64
		Uniques map[string]struct{}
	}
	dayOrder := make([]string, 0, days)
	dayMap := make(map[string]*dayBucket, days)
	for i := 0; i < days; i++ {
		d := periodStartWIB.AddDate(0, 0, i)
		key := d.Format("2006-01-02")
		dayOrder = append(dayOrder, key)
		dayMap[key] = &dayBucket{
			Date:    key,
			Label:   d.Format("02 Jan"),
			Uniques: make(map[string]struct{}),
		}
	}

	type pageAgg struct {
		Visits  int64
		Uniques map[string]struct{}
	}
	pageMap := make(map[string]*pageAgg)
	deviceMap := make(map[string]int64)
	referrerMap := make(map[string]int64)
	browserMap := make(map[string]int64)
	periodUniqueSet := make(map[string]struct{})
	todayUniqueSet := make(map[string]struct{})
	var periodVisits int64
	var todayVisits int64

	for _, item := range periodLogs {
		periodVisits++
		periodUniqueSet[item.VisitorID] = struct{}{}

		localTime := item.VisitedAt.In(wib)
		dateKey := localTime.Format("2006-01-02")
		if dateKey == todayDateKey {
			todayVisits++
			todayUniqueSet[item.VisitorID] = struct{}{}
		}
		if bucket, ok := dayMap[dateKey]; ok {
			bucket.Visits++
			bucket.Uniques[item.VisitorID] = struct{}{}
		}

		cleanPath := item.Path
		if idx := strings.Index(cleanPath, "?"); idx >= 0 {
			cleanPath = cleanPath[:idx]
		}
		if _, ok := pageMap[cleanPath]; !ok {
			pageMap[cleanPath] = &pageAgg{Uniques: make(map[string]struct{})}
		}
		pageMap[cleanPath].Visits++
		pageMap[cleanPath].Uniques[item.VisitorID] = struct{}{}

		dev := item.DeviceType
		if dev == "" {
			dev = "desktop"
		}
		deviceMap[dev]++

		ref := item.ReferrerDomain
		if ref == "" {
			ref = "Direct / Ketik Langsung"
		}
		referrerMap[ref]++

		br := item.Browser
		if br == "" {
			br = "Lainnya"
		}
		browserMap[br]++
	}

	dailyTrend := make([]gin.H, 0, len(dayOrder))
	for _, key := range dayOrder {
		b := dayMap[key]
		dailyTrend = append(dailyTrend, gin.H{
			"date":            b.Date,
			"label":           b.Label,
			"visits":          b.Visits,
			"unique_visitors": int64(len(b.Uniques)),
		})
	}

	type pageItem struct {
		Path           string `json:"path"`
		Visits         int64  `json:"visits"`
		UniqueVisitors int64  `json:"unique_visitors"`
	}
	topPages := make([]pageItem, 0, len(pageMap))
	for p, agg := range pageMap {
		topPages = append(topPages, pageItem{
			Path:           p,
			Visits:         agg.Visits,
			UniqueVisitors: int64(len(agg.Uniques)),
		})
	}
	sort.Slice(topPages, func(i, j int) bool {
		if topPages[i].Visits == topPages[j].Visits {
			return topPages[i].Path < topPages[j].Path
		}
		return topPages[i].Visits > topPages[j].Visits
	})
	if len(topPages) > 10 {
		topPages = topPages[:10]
	}

	type countShare struct {
		Name       string  `json:"name"`
		Visits     int64   `json:"visits"`
		Percentage float64 `json:"percentage"`
	}
	buildSortedShares := func(m map[string]int64, limit int) []countShare {
		items := make([]countShare, 0, len(m))
		for k, v := range m {
			pct := 0.0
			if periodVisits > 0 {
				pct = float64(v) * 100.0 / float64(periodVisits)
			}
			items = append(items, countShare{Name: k, Visits: v, Percentage: pct})
		}
		sort.Slice(items, func(i, j int) bool {
			if items[i].Visits == items[j].Visits {
				return items[i].Name < items[j].Name
			}
			return items[i].Visits > items[j].Visits
		})
		if limit > 0 && len(items) > limit {
			items = items[:limit]
		}
		return items
	}

	recentLimit := 15
	if len(periodLogs) < recentLimit {
		recentLimit = len(periodLogs)
	}
	recentVisits := make([]gin.H, 0, recentLimit)
	for i := 0; i < recentLimit; i++ {
		item := periodLogs[i]
		recentVisits = append(recentVisits, gin.H{
			"id":              item.ID,
			"path":            item.Path,
			"page_title":      item.PageTitle,
			"device_type":     item.DeviceType,
			"browser":         item.Browser,
			"os":              item.OS,
			"referrer_domain": item.ReferrerDomain,
			"visited_at":      item.VisitedAt,
		})
	}

	var settings model.PengaturanSistem
	database.DB.First(&settings)
	gaID := strings.TrimSpace(settings.GoogleAnalyticsID)
	gaSource := "database"
	if gaID == "" {
		envGA := strings.TrimSpace(os.Getenv("GA4_MEASUREMENT_ID"))
		if envGA != "" {
			gaID = envGA
			gaSource = "env"
		} else {
			gaSource = "unconfigured"
		}
	}

	response.Success(c, http.StatusOK, "Ringkasan analitik dan statistik pengunjung", gin.H{
		"days":              days,
		"ga_measurement_id": gaID,
		"ga_source":         gaSource,
		"overview": gin.H{
			"total_visits":    totalVisits,
			"unique_visitors": uniqueVisitors,
			"today_visits":    todayVisits,
			"today_unique":    int64(len(todayUniqueSet)),
			"period_visits":   periodVisits,
			"period_unique":   int64(len(periodUniqueSet)),
			"active_now":      activeNow,
		},
		"daily_trend":   dailyTrend,
		"top_pages":     topPages,
		"devices":       buildSortedShares(deviceMap, 5),
		"referrers":     buildSortedShares(referrerMap, 8),
		"browsers":      buildSortedShares(browserMap, 6),
		"recent_visits": recentVisits,
	})
}
