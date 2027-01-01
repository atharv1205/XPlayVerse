import checkoutNodeJssdk from "@paypal/checkout-server-sdk";
import paypalClient from "../config/paypal.js";
import User from "../models/User.js";

const { OrdersCaptureRequest, OrdersCreateRequest, OrdersGetRequest } = checkoutNodeJssdk.orders;

const PRICE = { currency_code: "USD", value: "1.00" };

const isPrice = (amount) => amount?.currency_code === PRICE.currency_code && Number(amount.value) === Number(PRICE.value);

// The order was made by this user for the right price.
export const isOwnOrder = (order, userId) => {
  const unit = order.purchase_units?.[0];
  return unit?.custom_id === userId && isPrice(unit.amount);
};

// The money has really arrived.
export const isPaid = (order) => {
  const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
  return order.status === "COMPLETED" && capture?.status === "COMPLETED" && isPrice(capture.amount);
};

export const createPaypalOrder = async (req, res) => {
  try {
    const request = new OrdersCreateRequest();
    request.prefer("return=representation");
    request.requestBody({
      intent: "CAPTURE",
      purchase_units: [{ custom_id: req.user.id, amount: PRICE }],
    });

    const order = await paypalClient.execute(request);
    res.status(200).json({ orderID: order.result.id });
  } catch (error) {
    console.error("PayPal create error:", error.message);
    res.status(502).json({ message: "PayPal order creation failed" });
  }
};

// Safe to repeat: an order that is already captured is only checked again.
export const capturePaypalOrder = async (req, res) => {
  try {
    const { orderID } = req.body;
    if (typeof orderID !== "string" || !/^[A-Z0-9]{1,40}$/i.test(orderID)) {
      return res.status(400).json({ message: "Invalid order" });
    }

    let { result: order } = await paypalClient.execute(new OrdersGetRequest(orderID));
    if (!isOwnOrder(order, req.user.id)) {
      return res.status(400).json({ message: "This payment does not belong to your account" });
    }

    if (order.status !== "COMPLETED") {
      const request = new OrdersCaptureRequest(orderID);
      request.prefer("return=representation");
      // The same request id makes PayPal repeat its answer instead of failing on a double click.
      request.payPalRequestId(orderID);
      request.requestBody({});
      order = (await paypalClient.execute(request)).result;
    }

    if (!isPaid(order)) {
      return res.status(400).json({ message: "The payment is not completed" });
    }

    await User.updateOne(
      { _id: req.user._id, isVerified: { $ne: true } },
      { isVerified: true, verificationDate: new Date() }
    );
    res.status(200).json({ success: true });
  } catch (error) {
    console.error("PayPal capture error:", error.message);
    // PayPal answers 4xx when the order is unknown or was not approved.
    const refused = error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 401;
    res.status(refused ? 400 : 502).json({ message: "Payment capture failed" });
  }
};
