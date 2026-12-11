const jwt = require("jsonwebtoken");
const axios = require("axios");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

async function testVerify() {
  const secret = process.env.JWT_SECRET || "mysecretkey";
  console.log("Using JWT_SECRET:", secret);
  
  const token = jwt.sign(
    {
      user_id: "58e9cf95-b727-4a14-9934-ba72d0a4fbcc",
      email: "madhushikaireshamali123@gmail.com",
      purpose: "email_verification"
    },
    secret,
    { expiresIn: "1h" }
  );

  console.log("Generated token:", token);
  
  try {
    const response = await axios.get(`http://localhost:5000/api/auth/verify-email?token=${token}`);
    console.log("Success response status:", response.status);
    console.log("Success response data:", response.data);
  } catch (error) {
    console.error("Error verifying:");
    if (error.response) {
      console.error("Response status:", error.response.status);
      console.error("Response data:", error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

testVerify();
