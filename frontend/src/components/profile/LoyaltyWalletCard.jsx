import { Award } from "lucide-react";
import { formatDate, money } from "../../utils/format";

/**
 * Displays loyalty reward balance and point earn/redeem/refund transactions.
 */
export default function LoyaltyWalletCard({ wallet, loading }) {
  const transactions = Array.isArray(wallet?.transactions)
    ? wallet.transactions
    : [];

  return (
    <section className="sf-card">
      <div className="sf-card-title">
        <Award size={18} aria-hidden="true" />
        <h2>Loyalty Rewards Wallet</h2>
      </div>

      {loading ? (
        <p className="sf-muted">Loading wallet...</p>
      ) : (
        <>
          <div className="sf-wallet-banner">
            <div>
              <span>Available Points</span>
              <strong>{wallet?.points ?? 0} pts</strong>
            </div>
            <div>
              <span>Cash Value</span>
              <strong>{money(wallet?.cashValue ?? 0)}</strong>
            </div>
          </div>

          {transactions.length === 0 ? (
            <p className="sf-muted">
              Earn 1 loyalty point for every ₹100 spent on MarketHub orders.
            </p>
          ) : (
            <ul className="sf-list">
              {transactions.slice(0, 6).map((tx, idx) => {
                const isRedeem = tx.type === "redeem";
                return (
                  <li key={tx._id || idx} className="sf-list-item">
                    <div>
                      <strong>{tx.description || tx.type}</strong>
                      <small className="sf-muted">
                        {tx.createdAt ? formatDate(tx.createdAt) : ""}
                      </small>
                    </div>
                    <strong className={isRedeem ? "sf-err" : "sf-ok"}>
                      {isRedeem ? "-" : "+"}
                      {Math.abs(tx.points ?? 0)} pts
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
