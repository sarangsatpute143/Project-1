import { IndianRupee, Package, ShoppingBag } from "lucide-react";
import { money } from "../../utils/format";

export default function AdminStats({
  stats = {},
  productsCount = 0,
  loading = false,
}) {
  const cards = [
    {
      title: "Products in store",
      value: productsCount,
      description: "Current catalogue",
      icon: Package,
    },
    {
      title: "Orders received",
      value: stats?.orders ?? 0,
      description: "All-time orders",
      icon: ShoppingBag,
    },
    {
      title: "Recorded revenue",
      value: money(stats?.revenue ?? 0),
      description: "Based on stored orders",
      icon: IndianRupee,
    },
  ];
  return (
    <section aria-busy={loading}>
      {cards.map((el) => {
        const Icon = el.icon;
        return (
          <article key={el.title}>
            <div>
              <Icon size={22} />
            </div>
            <p>{el.title}</p>
            {loading ? (
              <span className="stat-skeleton" aria-hidden="true" />
            ) : (
              <h3>{el.value}</h3>
            )}
            <small>{el.description}</small>
          </article>
        );
      })}
    </section>
  );
}
