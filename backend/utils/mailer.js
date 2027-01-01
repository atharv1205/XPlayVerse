import nodemailer from "nodemailer";

const hasEmail = () => Boolean(process.env.EMAIL && process.env.EMAIL_PASS);

export const canSendEmail = () => hasEmail() || process.env.NODE_ENV !== "production";

export const sendOTPEmail = async (email, otp) => {
  if (!hasEmail()) {
    console.log(`Email is not set up. OTP for ${email}: ${otp}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL,
      pass: process.env.EMAIL_PASS,
    },
  });
  await transporter.sendMail({
    from: process.env.EMAIL,
    to: email,
    subject: "Your Signup OTP | XPlayVerse",
    text: `Your OTP is ${otp}. It is valid for 5 minutes.`,
  });
};
