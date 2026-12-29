import { Link } from "react-router-dom";
import { ArrowLeft, PlusCircle } from "lucide-react";

export default function AdminHeader({ onAddProduct, canAddProduct = true }) {
  return (
    <header>
      <div>
        <Link to="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Back To StoreFront
        </Link>
        <p>MARKETHUB CONTROL ROOM</p>
        <h1>Store Dashboard</h1>
        <p>Manage Your Products, Customers, and Orders</p>
      </div>
      {canAddProduct && (
        <button type="button" onClick={onAddProduct} aria-label="Add product">
          <PlusCircle size={16} aria-hidden="true" />
          <span>Add Product</span>
        </button>
      )}
    </header>
  );
}
