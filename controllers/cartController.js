const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

exports.addToCart = async (req, res) => {
  try {
    const { userName, productId, quantity } = req.body;

    if (!userName || !userName.trim()) {
      return res.status(400).json({ message: 'User name is required' });
    }

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid product ID is required' });
    }

    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existing = await Cart.findOne({ userName: userName.trim(), productId });

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > product.stock) {
        return res.status(400).json({ message: `Only ${product.stock} items available in stock` });
      }
      existing.quantity = newQty;
      await existing.save();
      await existing.populate('productId');
      return res.status(200).json(existing);
    }

    if (quantity > product.stock) {
      return res.status(400).json({ message: `Only ${product.stock} items available in stock` });
    }

    const cartItem = new Cart({
      userName: userName.trim(),
      productId,
      quantity,
    });

    await cartItem.save();
    await cartItem.populate('productId');
    res.status(201).json(cartItem);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.getUserCart = async (req, res) => {
  try {
    const items = await Cart.find({ userName: req.params.userName.trim() })
      .populate('productId')
      .sort({ addedAt: -1 });
    res.status(200).json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateCartItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid cart item ID' });
    }

    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero' });
    }

    const cartItem = await Cart.findById(id);
    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    const product = await Product.findById(cartItem.productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (quantity > product.stock) {
      return res.status(400).json({ message: `Only ${product.stock} items available in stock` });
    }

    cartItem.quantity = quantity;
    await cartItem.save();
    await cartItem.populate('productId');
    res.status(200).json(cartItem);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.removeCartItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid cart item ID' });
    }

    const removed = await Cart.findByIdAndDelete(req.params.id);
    if (!removed) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    res.status(200).json({ message: 'Item removed from cart', item: removed });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
