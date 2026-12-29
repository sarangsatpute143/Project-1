import express from "express";
import {
  listCurrencyRates,
  convertCurrency,
} from "../controllers/currencyController.js";

const router = express.Router();

router.get("/rates", listCurrencyRates);
router.post("/convert", convertCurrency);

export default router;

