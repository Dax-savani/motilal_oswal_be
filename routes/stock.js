const express = require('express');
const stockRouter = express.Router();
const {
    createStock,
    getUserStocks,
    getStockById,
    updateStock,
    deleteStock, confirmStockOrder
} = require('../controllers/stock');
const {authMiddleware} = require("../middleware/auth");


stockRouter.post('/', authMiddleware, createStock);

stockRouter.post('/confirm', confirmStockOrder);

stockRouter.get('/', getUserStocks);

stockRouter.get('/:id', getStockById);

stockRouter.put('/:id', updateStock);

stockRouter.delete('/:id', deleteStock);

module.exports = stockRouter;
