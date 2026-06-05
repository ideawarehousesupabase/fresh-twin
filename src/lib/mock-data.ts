export const kpis = {
  totalSites: 142,
  refrigerationAssets: 1284,
  productsMonitored: 38420,
  highRiskProducts: 187,
  wastePrevented: "£284,560",
  complianceScore: 96.4,
};

export const spoilageRiskTrend = [
  { day: "Mon", risk: 42, prevented: 18 },
  { day: "Tue", risk: 38, prevented: 22 },
  { day: "Wed", risk: 51, prevented: 29 },
  { day: "Thu", risk: 47, prevented: 31 },
  { day: "Fri", risk: 62, prevented: 44 },
  { day: "Sat", risk: 58, prevented: 39 },
  { day: "Sun", risk: 49, prevented: 33 },
];

export const inventoryHealth = [
  { name: "Healthy", value: 78, color: "var(--color-chart-2)" },
  { name: "Watch", value: 16, color: "var(--color-chart-4)" },
  { name: "At Risk", value: 6, color: "var(--color-chart-5)" },
];

export const categoryBreakdown = [
  { category: "Dairy", count: 8420 },
  { category: "Meat", count: 6210 },
  { category: "Produce", count: 11240 },
  { category: "Frozen", count: 7180 },
  { category: "Deli", count: 5370 },
];

export const recentActivity = [
  { id: 1, title: "Shelf-life risk detected for Dairy Products", time: "2m ago", type: "risk" },
  { id: 2, title: "FEFO rotation recommendation generated", time: "14m ago", type: "fefo" },
  { id: 3, title: "Asset health inspection completed at Site #042", time: "1h ago", type: "asset" },
  { id: 4, title: "Compliance review completed for Region North", time: "3h ago", type: "compliance" },
  { id: 5, title: "Temperature anomaly resolved – Cold Storage 7", time: "5h ago", type: "asset" },
  { id: 6, title: "Margin protection alert: 28 SKUs flagged", time: "8h ago", type: "risk" },
];

export const sites = [
  { id: "S-001", name: "Camden High Street", type: "Grocery Store", location: "London, UK", status: "Operational" },
  { id: "S-002", name: "Shoreditch Express", type: "Convenience Store", location: "London, UK", status: "Operational" },
  { id: "S-003", name: "The Oak Hotel Kitchen", type: "Hospitality Location", location: "Manchester, UK", status: "Maintenance" },
  { id: "S-004", name: "FreshKitchen 24", type: "Dark Kitchen", location: "Birmingham, UK", status: "Operational" },
  { id: "S-005", name: "Greenwich Market Hall", type: "Grocery Store", location: "London, UK", status: "Operational" },
  { id: "S-006", name: "Leeds City Express", type: "Convenience Store", location: "Leeds, UK", status: "Operational" },
  { id: "S-007", name: "Bristol Harbour Bistro", type: "Hospitality Location", location: "Bristol, UK", status: "Operational" },
  { id: "S-008", name: "Edinburgh Cloud Kitchen", type: "Dark Kitchen", location: "Edinburgh, UK", status: "Attention" },
];

export const assets = [
  { id: "A-101", name: "Walk-in Cold Room A", type: "Cold Storage", site: "Camden High Street", health: "Healthy", temp: "2.4°C" },
  { id: "A-102", name: "Dairy Display Cabinet 3", type: "Display Cabinet", site: "Camden High Street", health: "Warning", temp: "5.1°C" },
  { id: "A-103", name: "Freezer Unit F-07", type: "Freezer Unit", site: "Shoreditch Express", health: "Healthy", temp: "-19.2°C" },
  { id: "A-104", name: "Meat Refrigeration Unit", type: "Refrigeration Unit", site: "The Oak Hotel Kitchen", health: "Attention Required", temp: "6.8°C" },
  { id: "A-105", name: "Produce Display 1", type: "Display Cabinet", site: "Greenwich Market Hall", health: "Healthy", temp: "3.0°C" },
  { id: "A-106", name: "Bulk Cold Storage", type: "Cold Storage", site: "FreshKitchen 24", health: "Healthy", temp: "1.8°C" },
  { id: "A-107", name: "Freezer Unit F-12", type: "Freezer Unit", site: "Leeds City Express", health: "Warning", temp: "-15.4°C" },
  { id: "A-108", name: "Deli Refrigeration", type: "Refrigeration Unit", site: "Bristol Harbour Bistro", health: "Healthy", temp: "3.6°C" },
];

export const inventory = [
  { id: "P-001", product: "Whole Milk 2L", category: "Dairy", quantity: 142, expiry: "2026-06-09", score: 88, risk: "Medium" },
  { id: "P-002", product: "Free Range Chicken Breast", category: "Meat", quantity: 64, expiry: "2026-06-07", score: 72, risk: "High" },
  { id: "P-003", product: "Greek Yogurt 500g", category: "Dairy", quantity: 210, expiry: "2026-06-14", score: 91, risk: "Low" },
  { id: "P-004", product: "Organic Spinach 200g", category: "Produce", quantity: 88, expiry: "2026-06-08", score: 68, risk: "High" },
  { id: "P-005", product: "Frozen Berries 1kg", category: "Frozen Foods", quantity: 320, expiry: "2026-12-01", score: 97, risk: "Low" },
  { id: "P-006", product: "Aged Cheddar 250g", category: "Deli", quantity: 95, expiry: "2026-07-20", score: 94, risk: "Low" },
  { id: "P-007", product: "Sliced Turkey 400g", category: "Deli", quantity: 47, expiry: "2026-06-10", score: 81, risk: "Medium" },
  { id: "P-008", product: "Salmon Fillet", category: "Meat", quantity: 38, expiry: "2026-06-06", score: 64, risk: "High" },
  { id: "P-009", product: "Strawberries 400g", category: "Produce", quantity: 124, expiry: "2026-06-09", score: 76, risk: "Medium" },
  { id: "P-010", product: "Frozen Peas 1kg", category: "Frozen Foods", quantity: 412, expiry: "2027-01-15", score: 98, risk: "Low" },
];

export const shelfLifeFlagship = [
  { product: "Whole Milk 2L", score: 88, risk: "Medium", action: "Prioritize Rotation" },
  { product: "Free Range Chicken Breast", score: 72, risk: "High", action: "Immediate Review" },
  { product: "Greek Yogurt 500g", score: 91, risk: "Low", action: "Continue Monitoring" },
  { product: "Organic Spinach 200g", score: 68, risk: "High", action: "Discount & Sell Today" },
  { product: "Salmon Fillet", score: 64, risk: "High", action: "Immediate Review" },
  { product: "Aged Cheddar 250g", score: 94, risk: "Low", action: "Continue Monitoring" },
  { product: "Sliced Turkey 400g", score: 81, risk: "Medium", action: "Prioritize Rotation" },
  { product: "Strawberries 400g", score: 76, risk: "Medium", action: "Move To Front" },
];

export const riskKpis = {
  high: 187,
  medium: 432,
  marginAtRisk: "£48,210",
  prevented: 1204,
};

export const riskDistribution = [
  { name: "Low", value: 3214, color: "var(--color-chart-2)" },
  { name: "Medium", value: 432, color: "var(--color-chart-4)" },
  { name: "High", value: 187, color: "var(--color-chart-5)" },
];

export const riskTrend = [
  { week: "W1", high: 220, medium: 480 },
  { week: "W2", high: 198, medium: 460 },
  { week: "W3", high: 215, medium: 442 },
  { week: "W4", high: 187, medium: 432 },
];

export const riskTable = [
  { product: "Free Range Chicken Breast", score: 72, margin: "£1,240", action: "Immediate Review" },
  { product: "Organic Spinach 200g", score: 68, margin: "£820", action: "Discount & Sell" },
  { product: "Salmon Fillet", score: 64, margin: "£1,680", action: "Immediate Review" },
  { product: "Strawberries 400g", score: 76, margin: "£540", action: "Move To Front" },
  { product: "Whole Milk 2L", score: 88, margin: "£320", action: "Prioritize Rotation" },
];

export const fefoRecommendations = [
  { product: "Greek Yogurt 500g", expiry: "2026-06-07", priority: "High", action: "Rotate Stock" },
  { product: "Whole Milk 2L", expiry: "2026-06-08", priority: "High", action: "Move To Front" },
  { product: "Sliced Turkey 400g", expiry: "2026-06-10", priority: "Medium", action: "Prioritize Sale" },
  { product: "Organic Spinach 200g", expiry: "2026-06-08", priority: "High", action: "Discount & Sell" },
  { product: "Aged Cheddar 250g", expiry: "2026-07-20", priority: "Low", action: "Review Inventory" },
  { product: "Strawberries 400g", expiry: "2026-06-09", priority: "Medium", action: "Move To Front" },
];

export const complianceKpis = {
  score: 96.4,
  auditReadiness: 92,
  tempChecks: 1842,
  operationalReadiness: 94,
};

export const complianceTrend = [
  { month: "Jan", score: 91 },
  { month: "Feb", score: 92 },
  { month: "Mar", score: 93 },
  { month: "Apr", score: 94 },
  { month: "May", score: 95 },
  { month: "Jun", score: 96.4 },
];

export const recentChecks = [
  { id: 1, site: "Camden High Street", check: "Temperature Audit", result: "Pass", date: "Today, 09:14" },
  { id: 2, site: "Shoreditch Express", check: "FEFO Compliance", result: "Pass", date: "Today, 08:02" },
  { id: 3, site: "The Oak Hotel Kitchen", check: "Asset Health Inspection", result: "Action Required", date: "Yesterday" },
  { id: 4, site: "FreshKitchen 24", check: "Storage Conditions", result: "Pass", date: "Yesterday" },
  { id: 5, site: "Greenwich Market Hall", check: "HACCP Review", result: "Pass", date: "2 days ago" },
];

export const reports = [
  { id: "waste", title: "Waste Reduction Report", desc: "Quantified waste prevented across all sites and categories.", metric: "£284,560 saved" },
  { id: "asset", title: "Asset Health Report", desc: "Cold-chain asset performance, anomalies, and maintenance trends.", metric: "1,284 assets" },
  { id: "shelf", title: "Shelf-Life Report", desc: "Aggregate shelf-life scores and rotation effectiveness.", metric: "Avg score 87.2" },
  { id: "compliance", title: "Compliance Report", desc: "Audit readiness, temperature checks, and operational compliance.", metric: "96.4% compliant" },
];
