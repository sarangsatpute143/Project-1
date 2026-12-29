import { useEffect, useState } from "react";
import {
  getAbandonedCartsReport,
  getLowStockAlerts,
  getProduct,
  getRevenueAnalytics,
  getTopProductsAnalytics,
} from "../../services/api";
import type { Product } from "../../types";
import AnalyticsAbandonedCartsCard from "./AnalyticsAbandonedCartsCard";
import AnalyticsLowStockCard from "./AnalyticsLowStockCard";
import AnalyticsRevenueCard from "./AnalyticsRevenueCard";
import AnalyticsTopProductsCard from "./AnalyticsTopProductsCard";
import { getErrorMessage, getRecordId } from "./adminHelpers";

export interface AdminAnalyticsProps {
  products?: Product[];
  onEditProduct: (product: Product) => void;
  showToast: (message: string) => void;
}

/**
 * Analytics & Inventory Alerts dashboard tab.
 * Fetches analytics metrics and delegates rendering to focused card components.
 */
export default function AdminAnalytics({
  products = [],
  onEditProduct,
  showToast,
}: AdminAnalyticsProps) {
  const [period, setPeriod] = useState("30d");
  const [threshold, setThreshold] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [revenueData, setRevenueData] = useState<{
    summary: { totalRevenue: number; totalOrders: number; averageOrderValue: number };
    chartData: Array<{ date: string; revenue: number; orders: number }>;
  }>({
    summary: { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 },
    chartData: [],
  });
  const [topProducts, setTopProducts] = useState<unknown[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  const [cartReport, setCartReport] = useState<{
    message?: string;
    found?: number;
    emailsDispatched?: number;
  } | null>(null);
  const [scanningCarts, setScanningCarts] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const [revRes, topRes, stockRes] = await Promise.all([
          getRevenueAnalytics({ period }),
          getTopProductsAnalytics(),
          getLowStockAlerts(threshold),
        ]);

        if (isCancelled) return;

        setRevenueData({
          summary: revRes?.summary || {
            totalRevenue: 0,
            totalOrders: 0,
            averageOrderValue: 0,
          },
          chartData: Array.isArray(revRes?.chartData) ? revRes.chartData : [],
        });

        const topList = Array.isArray(topRes)
          ? topRes
          : (topRes as { topProducts?: unknown[]; products?: unknown[] })
              ?.topProducts ||
            (topRes as { products?: unknown[] })?.products ||
            [];
        setTopProducts(topList);

        const stockList = Array.isArray(stockRes)
          ? (stockRes as Product[])
          : (stockRes as { products?: Product[]; alerts?: Product[] })
              ?.products ||
            (stockRes as { alerts?: Product[] })?.alerts ||
            [];
        setLowStockProducts(stockList);
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load analytics data."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      isCancelled = true;
    };
  }, [period, threshold, reloadKey]);

  async function handleRunAbandonedCartScan() {
    try {
      setScanningCarts(true);
      const report = await getAbandonedCartsReport();
      setCartReport(report);
      showToast(
        report?.message ||
          `Found ${report?.found ?? 0} abandoned cart(s); sent ${report?.emailsDispatched ?? 0} email(s).`,
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Could not scan abandoned carts."));
    } finally {
      setScanningCarts(false);
    }
  }

  async function handleRestockClick(alertProduct: Product) {
    const alertId = getRecordId(alertProduct);
    let fullProduct = products.find((item) => getRecordId(item) === alertId);

    if (!fullProduct && alertId) {
      try {
        fullProduct = await getProduct(alertId);
      } catch {
        fullProduct = alertProduct;
      }
    }

    onEditProduct(fullProduct || alertProduct);
  }

  return (
    <div className="admin-stack">
      <AnalyticsRevenueCard
        period={period}
        onPeriodChange={setPeriod}
        loading={loading}
        error={error}
        revenueData={revenueData}
        onRefresh={() => setReloadKey((k) => k + 1)}
      />

      <div className="two-col-grid">
        <AnalyticsLowStockCard
          threshold={threshold}
          onThresholdChange={setThreshold}
          lowStockProducts={lowStockProducts}
          onRestock={handleRestockClick}
        />

        <AnalyticsTopProductsCard topProducts={topProducts} />
      </div>

      <AnalyticsAbandonedCartsCard
        cartReport={cartReport}
        scanningCarts={scanningCarts}
        onScan={handleRunAbandonedCartScan}
      />
    </div>
  );
}
