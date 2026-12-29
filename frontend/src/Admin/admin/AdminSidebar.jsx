import {
  BarChart3,
  LayoutDashboard,
  Package,
  Settings2,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

export default function AdminSidebar({
  activeTab,
  setTab,
  allowedTabs,
  productsCount = 0,
  ordersCount = 0,
}) {
  const navigation = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "products",
      label: "Products",
      icon: Package,
    },
    {
      id: "orders",
      label: "Orders",
      icon: ShoppingBag,
    },
    {
      id: "analytics",
      label: "Analytics",
      icon: BarChart3,
    },
    {
      id: "operations",
      label: "Operations",
      icon: Settings2,
    },
    {
      id: "staff",
      label: "Staff & Audit",
      icon: ShieldCheck,
    },
  ];

  const visibleNavigation = Array.isArray(allowedTabs)
    ? navigation.filter((item) => allowedTabs.includes(item.id))
    : navigation;

  const countsByTab = {
    products: productsCount,
    orders: ordersCount,
  };

  return (
    <aside>
      <div>
        <span>MH</span>
        <div>
          <span>MarketHub</span>
          <span>Administration</span>
        </div>
      </div>

      <nav>
        {visibleNavigation.map((el) => {
          const Icon = el.icon;
          const isActive = activeTab === el.id;
          const count = countsByTab[el.id] ?? null;

          return (
            <button
              type="button"
              key={el.id}
              onClick={() => setTab(el.id)}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{el.label}</span>
              {count !== null && <span>{count}</span>}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
