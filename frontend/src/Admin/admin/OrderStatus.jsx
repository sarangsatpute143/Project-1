import { ORDER_STATUSES } from "./adminHelpers";

export default function OrderStatus({ value, onChange, disabled = false }) {
  const currentValue = value || "Received";
  const options = ORDER_STATUSES.includes(currentValue)
    ? ORDER_STATUSES
    : [currentValue, ...ORDER_STATUSES];

  // Handle status change
  function handleChange(event) {
    const newStatus = event.target.value;

    onChange(newStatus);
  }

  return (
    <select
      className="status-select"
      value={currentValue}
      onChange={handleChange}
      disabled={disabled}
      aria-label="Update order status"
    >
      {options.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}
