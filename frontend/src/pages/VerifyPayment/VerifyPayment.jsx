import { PayPalButtons, PayPalScriptProvider, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Box, Button, Typography } from "@mui/material";
import api, { errorText } from "../../api";
import { useAuth } from "../../auth";
import { useToast } from "../../toast";
import EmptyState from "../../components/EmptyState";
import Loading from "../../components/Loading";
import PageHead from "../../components/PageHead";

const CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID;

const Buttons = () => {
  const { refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [{ isPending, isRejected }] = usePayPalScriptReducer();

  const createOrder = async () => (await api.post("/paypal/create-order")).data.orderID;

  const onApprove = async ({ orderID }) => {
    try {
      await api.post("/paypal/capture-order", { orderID });
      if ((await refresh())?.isVerified) {
        toast("You are verified");
        navigate("/profile");
      } else {
        toast("The payment is not confirmed yet. Check your PayPal account before paying again.", "warning");
      }
    } catch (err) {
      toast(errorText(err, "Could not confirm the payment. Check your PayPal account before paying again."), "error");
    }
  };

  if (isRejected) {
    return (
      <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => window.location.reload()}>Reload</Button>}>
        PayPal did not load. Check your connection or ad blocker.
      </Alert>
    );
  }

  return (
    <>
      {isPending && <Loading label="Loading PayPal" />}
      <PayPalButtons
        style={{ layout: "vertical", shape: "rect", label: "pay" }}
        createOrder={createOrder}
        onApprove={onApprove}
        onCancel={() => toast("Payment cancelled. You were not charged.", "info")}
        onError={() => toast("PayPal could not complete the payment. Please try again.", "error")}
      />
    </>
  );
};

const VerifyPayment = () => {
  const { user } = useAuth();
  const back = <Button variant="outlined" component={Link} to="/profile">Back to your profile</Button>;

  return (
    <Box sx={{ maxWidth: 560 }}>
      <PageHead title="Get verified" text="The badge means your payment was confirmed. It does not vouch for how someone behaves. The show-up record does that." />
      {user.isVerified ? (
        <EmptyState title="You are already verified" text="The badge shows next to your username.">{back}</EmptyState>
      ) : !CLIENT_ID ? (
        <EmptyState title="Payments are not set up" text="Verification is not available here yet.">{back}</EmptyState>
      ) : (
        <>
          <PayPalScriptProvider options={{ "client-id": CLIENT_ID }}>
            <Buttons />
          </PayPalScriptProvider>
          <Typography color="text.secondary" sx={{ my: 2 }}>PayPal shows the amount before you confirm.</Typography>
          {back}
        </>
      )}
    </Box>
  );
};

export default VerifyPayment;
