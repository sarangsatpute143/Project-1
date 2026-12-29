import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { memoryProducts } from "../data/memoryStore.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

// In-memory fallback cart store
const memoryCarts = new Map();

export async function getCart(req, res, next) {
  try {
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      let cart = await Cart.findOne({ userId }).populate({
        path: "items.productId",
        select: "name price image stock active category",
      });

      if (!cart) {
        cart = await Cart.create({ userId, items: [] });
      }

      // Filter out products that were deleted or deactivated
      const validItems = cart.items
        .filter((item) => item.productId && item.productId.active !== false)
        .map((item) => ({
          productId: String(item.productId._id),
          name: item.productId.name,
          price: item.productId.price,
          image: item.productId.image,
          stock: item.productId.stock,
          quantity: item.quantity,
          total: item.productId.price * item.quantity,
        }));

      const subtotal = validItems.reduce((sum, item) => sum + item.total, 0);

      return res.json({
        items: validItems,
        itemCount: validItems.reduce((sum, item) => sum + item.quantity, 0),
        subtotal,
      });
    }

    const cart = memoryCarts.get(userId) || [];
    const validItems = cart.map((item) => {
      const prod = memoryProducts.find((p) => String(p._id) === item.productId);
      return {
        productId: item.productId,
        name: prod?.name || "Product",
        price: prod?.price || 0,
        image: prod?.image || "",
        stock: prod?.stock || 0,
        quantity: item.quantity,
        total: (prod?.price || 0) * item.quantity,
      };
    });

    const subtotal = validItems.reduce((sum, item) => sum + item.total, 0);
    return res.json({
      items: validItems,
      itemCount: validItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
    });
  } catch (error) {
    next(error);
  }
}

export async function addToCart(req, res, next) {
  try {
    const userId = String(req.user._id);
    const { productId, quantity = 1 } = req.body || {};
    const numQty = Math.max(1, parseInt(quantity) || 1);

    if (!productId) {
      return res.status(400).json({ message: "Product ID is required." });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      const product = await Product.findOne({ _id: productId, active: true });
      if (!product) {
        return res.status(404).json({ message: "Product not found or inactive." });
      }

      let cart = await Cart.findOne({ userId });
      if (!cart) {
        cart = new Cart({ userId, items: [] });
      }

      const existingIndex = cart.items.findIndex(
        (item) => String(item.productId) === String(productId)
      );

      if (existingIndex > -1) {
        cart.items[existingIndex].quantity += numQty;
      } else {
        cart.items.push({ productId, quantity: numQty });
      }

      await cart.save();
      return res.status(200).json({ message: "Added to cart successfully." });
    }

    let cart = memoryCarts.get(userId) || [];
    const idx = cart.findIndex((i) => i.productId === productId);
    if (idx > -1) {
      cart[idx].quantity += numQty;
    } else {
      cart.push({ productId, quantity: numQty });
    }
    memoryCarts.set(userId, cart);

    return res.status(200).json({ message: "Added to cart successfully." });
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(req, res, next) {
  try {
    const userId = String(req.user._id);
    const { productId } = req.params;
    const { quantity } = req.body || {};
    const numQty = parseInt(quantity);

    if (!Number.isInteger(numQty) || numQty < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1." });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      const cart = await Cart.findOne({ userId });
      if (!cart) {
        return res.status(404).json({ message: "Cart not found." });
      }

      const item = cart.items.find(
        (i) => String(i.productId) === String(productId)
      );
      if (!item) {
        return res.status(404).json({ message: "Item not in cart." });
      }

      item.quantity = numQty;
      await cart.save();

      return res.json({ message: "Cart updated successfully." });
    }

    const cart = memoryCarts.get(userId) || [];
    const item = cart.find((i) => i.productId === productId);
    if (item) {
      item.quantity = numQty;
    }
    return res.json({ message: "Cart updated successfully." });
  } catch (error) {
    next(error);
  }
}

export async function removeFromCart(req, res, next) {
  try {
    const userId = String(req.user._id);
    const { productId } = req.params;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      await Cart.updateOne(
        { userId },
        { $pull: { items: { productId } } }
      );
      return res.json({ message: "Item removed from cart." });
    }

    let cart = memoryCarts.get(userId) || [];
    cart = cart.filter((i) => i.productId !== productId);
    memoryCarts.set(userId, cart);

    return res.json({ message: "Item removed from cart." });
  } catch (error) {
    next(error);
  }
}

export async function clearCart(req, res, next) {
  try {
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      await Cart.updateOne({ userId }, { $set: { items: [] } });
      return res.json({ message: "Cart cleared." });
    }

    memoryCarts.set(userId, []);
    return res.json({ message: "Cart cleared." });
  } catch (error) {
    next(error);
  }
}

