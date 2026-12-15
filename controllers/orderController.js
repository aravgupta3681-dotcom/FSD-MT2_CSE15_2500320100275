const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');

exports.placeOrder = async (req, res) => {
  try {
    const { userName, products } = req.body;

    if (!userName || !userName.trim()) {
      return res.status(400).json({ message: 'User name is required' });
    }

    const cleanUser = userName.trim();
    let itemsToOrder = products;
    let fromCart = false;

    if (!Array.isArray(itemsToOrder) || itemsToOrder.length === 0) {
      const userCart = await Cart.find({ userName: cleanUser });
      if (userCart.length === 0) {
        return res.status(400).json({ message: 'No products provided and cart is empty' });
      }
      itemsToOrder = userCart.map((c) => ({
        productId: c.productId.toString(),
        quantity: c.quantity,
      }));
      fromCart = true;
    }

    const qtyByProduct = {};
    for (const item of itemsToOrder) {
      if (!item.productId || !mongoose.Types.ObjectId.isValid(item.productId)) {
        return res.status(400).json({ message: 'Invalid product ID in order' });
      }
      if (typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        return res.status(400).json({ message: 'Quantity must be greater than zero' });
      }
      const pid = item.productId.toString();
      qtyByProduct[pid] = (qtyByProduct[pid] || 0) + item.quantity;
    }

    const orderItems = [];
    const productsToUpdate = [];
    let totalAmount = 0;

    for (const pid of Object.keys(qtyByProduct)) {
      const qty = qtyByProduct[pid];
      const product = await Product.findById(pid);

      if (!product) {
        return res.status(404).json({ message: `Product not found: ${pid}` });
      }

      if (product.stock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.productName}. Available: ${product.stock}`,
        });
      }

      productsToUpdate.push({ product, qty });
      orderItems.push({
        productId: product._id,
        productName: product.productName,
        price: product.price,
        quantity: qty,
      });
      totalAmount += product.price * qty;
    }

    for (const entry of productsToUpdate) {
      entry.product.stock -= entry.qty;
      await entry.product.save();
    }

    const order = new Order({
      userName: cleanUser,
      products: orderItems,
      totalAmount,
      orderStatus: 'Placed',
    });

    const savedOrder = await order.save();

    if (fromCart) {
      await Cart.deleteMany({ userName: cleanUser });
    }

    res.status(201).json(savedOrder);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('products.productId', 'productName category price')
      .sort({ orderDate: -1 });
    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const order = await Order.findById(req.params.id).populate(
      'products.productId',
      'productName category price'
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.status(200).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const status = req.body.orderStatus || req.body.status;
    if (status !== 'Shipped' && status !== 'Delivered') {
      return res.status(400).json({ message: 'Order status can only be updated to Shipped or Delivered' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.orderStatus = status;
    await order.save();
    res.status(200).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
