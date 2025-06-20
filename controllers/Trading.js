const axios = require('axios');
const User = require('../models/User');

const { MOTILAL_ORDER_API } = process.env;

// Helper function to place order via Motilal API
const placeMotilalOrder = async (authtoken, orderData) => {
    try {
        const response = await axios.post(MOTILAL_ORDER_API, orderData, {
            headers: {
                'Accept': 'application/json',
                'Authorization': authtoken,
                'Content-Type': 'application/json'
            }
        });
        return response.data;
    } catch (error) {
        console.error('Motilal API Error:', error.response?.data || error.message);
        throw error;
    }
};

// Buy Stock
exports.buyStock = async (req, res) => {
    try {
        const userId = req.user.id;
        const { symbol, quantity, price, orderType, exchange } = req.body;

        // Get user details
        const user = await User.findById(userId).populate('refUser');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if user has approved ref user
        if (!user.isRefUserApproved) {
            return res.status(400).json({
                message: 'Ref user approval required for trading'
            });
        }

        // Place buy order for main user
        const buyOrderData = {
            symbol: symbol,
            quantity: quantity,
            price: price,
            orderType: orderType || 'MARKET',
            exchange: exchange,
            transactionType: 'BUY'
        };

        const buyOrderResult = await placeMotilalOrder(user.authtoken, buyOrderData);

        if (buyOrderResult.status === 'SUCCESS') {
            // Place opposite sell order for ref user
            const sellOrderData = {
                symbol: symbol,
                quantity: quantity,
                price: price,
                orderType: orderType || 'MARKET',
                exchange: exchange,
                transactionType: 'SELL'
            };

            try {
                const refUserSellResult = await placeMotilalOrder(
                    user.refUser.authtoken,
                    sellOrderData
                );

                // Emit WebSocket events
                const io = req.app.get('io');

                // Notify main user
                io.to(`user_${userId}`).emit('orderPlaced', {
                    type: 'BUY',
                    symbol: symbol,
                    quantity: quantity,
                    price: price,
                    orderId: buyOrderResult.data?.orderId,
                    status: 'SUCCESS'
                });

                // Notify ref user
                io.to(`user_${user.refUser._id}`).emit('mirrorOrderPlaced', {
                    type: 'SELL',
                    symbol: symbol,
                    quantity: quantity,
                    price: price,
                    orderId: refUserSellResult.data?.orderId,
                    status: 'SUCCESS',
                    triggeredBy: {
                        name: user.name,
                        clientcode: user.clientcode
                    }
                });

                res.json({
                    message: 'Buy order placed successfully',
                    userOrder: buyOrderResult,
                    refUserOrder: refUserSellResult
                });

            } catch (refOrderError) {
                // If ref user order fails, notify about partial success
                const io = req.app.get('io');
                io.to(`user_${userId}`).emit('orderPlaced', {
                    type: 'BUY',
                    symbol: symbol,
                    quantity: quantity,
                    price: price,
                    orderId: buyOrderResult.data?.orderId,
                    status: 'SUCCESS',
                    warning: 'Ref user mirror order failed'
                });

                res.json({
                    message: 'Buy order placed but ref user mirror order failed',
                    userOrder: buyOrderResult,
                    refUserOrderError: refOrderError.message
                });
            }

        } else {
            res.status(400).json({
                message: 'Failed to place buy order',
                error: buyOrderResult
            });
        }

    } catch (error) {
        console.error('Error in buy stock:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Sell Stock
exports.sellStock = async (req, res) => {
    try {
        const userId = req.user.id;
        const { symbol, quantity, price, orderType, exchange } = req.body;

        // Get user details
        const user = await User.findById(userId).populate('refUser');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if user has approved ref user
        if (!user.isRefUserApproved) {
            return res.status(400).json({
                message: 'Ref user approval required for trading'
            });
        }

        // Place sell order for main user
        const sellOrderData = {
            symbol: symbol,
            quantity: quantity,
            price: price,
            orderType: orderType || 'MARKET',
            exchange: exchange,
            transactionType: 'SELL'
        };

        const sellOrderResult = await placeMotilalOrder(user.authtoken, sellOrderData);

        if (sellOrderResult.status === 'SUCCESS') {
            // Place opposite buy order for ref user
            const buyOrderData = {
                symbol: symbol,
                quantity: quantity,
                price: price,
                orderType: orderType || 'MARKET',
                exchange: exchange,
                transactionType: 'BUY'
            };

            try {
                const refUserBuyResult = await placeMotilalOrder(
                    user.refUser.authtoken,
                    buyOrderData
                );

                // Emit WebSocket events
                const io = req.app.get('io');

                // Notify main user
                io.to(`user_${userId}`).emit('orderPlaced', {
                    type: 'SELL',
                    symbol: symbol,
                    quantity: quantity,
                    price: price,
                    orderId: sellOrderResult.data?.orderId,
                    status: 'SUCCESS'
                });

                // Notify ref user
                io.to(`user_${user.refUser._id}`).emit('mirrorOrderPlaced', {
                    type: 'BUY',
                    symbol: symbol,
                    quantity: quantity,
                    price: price,
                    orderId: refUserBuyResult.data?.orderId,
                    status: 'SUCCESS',
                    triggeredBy: {
                        name: user.name,
                        clientcode: user.clientcode
                    }
                });

                res.json({
                    message: 'Sell order placed successfully',
                    userOrder: sellOrderResult,
                    refUserOrder: refUserBuyResult
                });

            } catch (refOrderError) {
                // If ref user order fails, notify about partial success
                const io = req.app.get('io');
                io.to(`user_${userId}`).emit('orderPlaced', {
                    type: 'SELL',
                    symbol: symbol,
                    quantity: quantity,
                    price: price,
                    orderId: sellOrderResult.data?.orderId,
                    status: 'SUCCESS',
                    warning: 'Ref user mirror order failed'
                });

                res.json({
                    message: 'Sell order placed but ref user mirror order failed',
                    userOrder: sellOrderResult,
                    refUserOrderError: refOrderError.message
                });
            }

        } else {
            res.status(400).json({
                message: 'Failed to place sell order',
                error: sellOrderResult
            });
        }

    } catch (error) {
        console.error('Error in sell stock:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};