import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

const memoryWishlists = new Map();

export async function getWishlist(req, res, next) {
  try {
    const userId = String(req.user._id);

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      let wishlist = await Wishlist.findOne({ userId }).populate({
        path: "products",
        match: { active: true },
        select: "name price compareAt image rating reviews badge stock category",
      });

      if (!wishlist) {
        wishlist = await Wishlist.create({ userId, products: [] });
      }

      return res.json({ products: wishlist.products || [] });
    }

    const products = memoryWishlists.get(userId) || [];
    return res.json({ products });
  } catch (error) {
    next(error);
  }
}

export async function toggleWishlist(req, res, next) {
  try {
    const userId = String(req.user._id);
    const { productId } = req.body || {};

    if (!productId) {
      return res.status(400).json({ message: "Product ID is required." });
    }

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      const product = await Product.findOne({ _id: productId, active: true });
      if (!product) {
        return res.status(404).json({ message: "Product not found." });
      }

      let wishlist = await Wishlist.findOne({ userId });
      if (!wishlist) {
        wishlist = new Wishlist({ userId, products: [] });
      }

      const index = wishlist.products.findIndex(
        (id) => String(id) === String(productId)
      );

      let saved = false;
      if (index > -1) {
        wishlist.products.splice(index, 1);
        saved = false;
      } else {
        wishlist.products.push(productId);
        saved = true;
      }

      await wishlist.save();

      return res.json({
        saved,
        message: saved ? "Added to wishlist." : "Removed from wishlist.",
      });
    }

    let list = memoryWishlists.get(userId) || [];
    const idx = list.findIndex((id) => id === productId);
    let saved = false;
    if (idx > -1) {
      list.splice(idx, 1);
    } else {
      list.push(productId);
      saved = true;
    }
    memoryWishlists.set(userId, list);

    return res.json({
      saved,
      message: saved ? "Added to wishlist." : "Removed from wishlist.",
    });
  } catch (error) {
    next(error);
  }
}

export async function removeFromWishlist(req, res, next) {
  try {
    const userId = String(req.user._id);
    const { productId } = req.params;

    if (isDatabaseConnected() && mongoose.Types.ObjectId.isValid(userId)) {
      await Wishlist.updateOne(
        { userId },
        { $pull: { products: productId } }
      );
      return res.json({ message: "Removed from wishlist." });
    }

    let list = memoryWishlists.get(userId) || [];
    list = list.filter((id) => id !== productId);
    memoryWishlists.set(userId, list);

    return res.json({ message: "Removed from wishlist." });
  } catch (error) {
    next(error);
  }
}

