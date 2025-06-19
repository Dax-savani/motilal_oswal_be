//
// // Create a new stock
// const Stock = require('../model/stock');
// const User = require('../model/user');
// const nodemailer = require('nodemailer');
// require('dotenv').config();
//
//
// // create OTP helper
// const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();
//
//
// const transporter = nodemailer.createTransport({
//     host: "smtp.gmail.com",
//     port: 587,
//     secure: false, // true for port 465, false for 587
//     auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS
//     }
// });
//
// const createStock = async (req, res) => {
//     try {
//         const { stockName, price, quantity, action } = req.body;
//         const user = req.user;
//
//         if (!user.createdBy) {
//             return res.status(400).json({ success: false, message: 'No createdBy user found' });
//         }
//
//         const creator = await User.findById(user.createdBy);
//         if (!creator || !creator.email) {
//             return res.status(400).json({ success: false, message: 'CreatedBy user does not exist or has no email' });
//         }
//
//         const otp = generateOTP();
//
//         const stock = new Stock({
//             userId: user._id,
//             stockName,
//             price,
//             quantity,
//             action,
//             otp,
//             otpExpiresAt: Date.now() + 15 * 60 * 1000,
//             status: 'pending',
//             createdById: creator._id, // Ensure this field exists in model
//         });
//
//         await stock.save();
//
//         console.log({
//             from: process.env.EMAIL_USER,
//             to: creator.email,
//             subject: 'Stock Order Confirmation OTP',
//             text: `Your OTP to confirm the stock order for ${stockName} is: ${otp}`
//         })
//
//         await transporter.sendMail({
//             from: process.env.EMAIL_USER,
//             to: creator.email,
//             subject: 'Stock Order Confirmation OTP',
//             text: `Your OTP to confirm the stock order for ${stockName} is: ${otp}`
//         });
//
//         res.status(200).json({ success: true, message: 'OTP sent to creator for confirmation' });
//     } catch (error) {
//         console.error(error);
//         res.status(500).json({ success: false, message: 'Error initiating stock order', error: error.message });
//     }
// };
//
//
// const confirmStockOrder = async (req, res) => {
//     try {
//         const { otp } = req.body;
//
//         const pending = await Stock.findOne({
//             otp,
//             otpExpiresAt: { $gt: Date.now() },
//             status: 'pending'
//         });
//
//         if (!pending) {
//             return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
//         }
//
//         const inverseAction = pending.action === 'buy' ? 'sell' : 'buy';
//
//         // Mark the original as confirmed
//         pending.status = 'confirmed';
//         pending.otp = undefined;
//         pending.otpExpiresAt = undefined;
//         await pending.save();
//         console.log(pending)
//         // Create the reverse transaction for creator
//         const stockForCreator = new Stock({
//             stockName: pending.stockName,
//             price: pending.price,
//             quantity: pending.quantity,
//             action: inverseAction,
//             userId: pending._id,
//             status: 'confirmed'
//         });
//
//         await stockForCreator.save();
//
//         res.status(201).json({ success: true, message: 'Stock order confirmed and placed successfully' });
//     } catch (error) {
//         res.status(500).json({ success: false, message: 'Error confirming stock order', error: error.message });
//     }
// };
//
//
//
// // Get all stocks for logged-in user
// const getUserStocks = async (req, res) => {
//     try {
//         const stocks = await Stock.find({ userId: req.user._id });
//         res.status(200).json({ success: true, data: stocks });
//     } catch (error) {
//         res.status(500).json({ success: false, message: 'Error fetching stocks', error: error.message });
//     }
// };
//
// // Get single stock by ID (only if it belongs to user)
// const getStockById = async (req, res) => {
//     try {
//         const stock = await Stock.findOne({ _id: req.params.id, userId: req.user._id });
//
//         if (!stock) {
//             return res.status(404).json({ success: false, message: 'Stock not found' });
//         }
//
//         res.status(200).json({ success: true, data: stock });
//     } catch (error) {
//         res.status(500).json({ success: false, message: 'Error fetching stock', error: error.message });
//     }
// };
//
// // Update stock (only if it belongs to user)
// const updateStock = async (req, res) => {
//     try {
//         const { stockName, price, quantity, action } = req.body;
//
//         const updatedStock = await Stock.findOneAndUpdate(
//             { _id: req.params.id, userId: req.user._id },
//             { stockName, price, quantity, action },
//             { new: true, runValidators: true }
//         );
//
//         if (!updatedStock) {
//             return res.status(404).json({ success: false, message: 'Stock not found or unauthorized' });
//         }
//
//         res.status(200).json({ success: true, data: updatedStock });
//     } catch (error) {
//         res.status(500).json({ success: false, message: 'Error updating stock', error: error.message });
//     }
// };
//
// // Delete stock (only if it belongs to user)
// const deleteStock = async (req, res) => {
//     try {
//         const deletedStock = await Stock.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
//
//         if (!deletedStock) {
//             return res.status(404).json({ success: false, message: 'Stock not found or unauthorized' });
//         }
//
//         res.status(200).json({ success: true, message: 'Stock deleted successfully' });
//     } catch (error) {
//         res.status(500).json({ success: false, message: 'Error deleting stock', error: error.message });
//     }
// };
//
// module.exports = {
//     createStock,
//     getUserStocks,
//     getStockById,
//     updateStock,
//     deleteStock,
//     confirmStockOrder
// };
