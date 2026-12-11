const nodemailer = require("nodemailer");

let transporter = null;
let initializationPromise = null;

const createAndVerifyTransporter = async () => {
    const isGmailConfigured =
        process.env.EMAIL_USER &&
        process.env.EMAIL_PASS &&
        process.env.EMAIL_PASS !== "your_app_password_here";

    let instance;

    if (isGmailConfigured) {
        console.log(`[EmailService] Initializing Gmail SMTP transporter for ${process.env.EMAIL_USER}...`);
        instance = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            secure: true, // true for port 465
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    } else {
        console.warn("⚠️ [EmailService] Gmail credentials not fully configured in environment. Falling back to Ethereal Email transporter.");
        const testAccount = await nodemailer.createTestAccount();
        instance = nodemailer.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false, // true for 465, false for other ports
            auth: {
                user: testAccount.user, // generated ethereal user
                pass: testAccount.pass, // generated ethereal password
            },
        });
        console.log(`[EmailService] Ethereal Email transporter initialized for ${testAccount.user}`);
    }

    try {
        await instance.verify();
        console.log("✅ [EmailService] SMTP Transporter connection verified successfully.");
    } catch (verifyError) {
        console.error("❌ [EmailService] SMTP Transporter verification failed:", verifyError.message || verifyError);
        throw verifyError;
    }

    return instance;
};

const getTransporter = async () => {
    if (transporter) {
        return transporter;
    }

    if (!initializationPromise) {
        initializationPromise = createAndVerifyTransporter()
            .then((verifiedTransporter) => {
                transporter = verifiedTransporter;
                return transporter;
            })
            .catch((error) => {
                initializationPromise = null;
                throw error;
            });
    }

    return await initializationPromise;
};

/**
 * Send an email
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} text - Plain text body
 * @param {string} html - HTML body
 */
const sendEmail = async (to, subject, text, html) => {
    try {
        const activeTransporter = await getTransporter();
        const senderEmail = process.env.EMAIL_USER || "noreply@imacmobile.com";

        const info = await activeTransporter.sendMail({
            from: `"iMac Mobile System" <${senderEmail}>`, // sender address
            to, // list of receivers
            subject, // Subject line
            text, // plain text body
            html, // html body
        });

        console.log("✅ [EmailService] Message sent: %s to %s", info.messageId, to);

        // Preview only available when sending through an Ethereal account
        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
            console.log("[EmailService] Preview URL: %s", previewUrl);
        }

        return info;
    } catch (error) {
        console.error("❌ [EmailService] Error sending email to %s:", to, error.message || error);
        throw error;
    }
};

const sendOrderConfirmationEmail = async (orderId) => {
    try {
        const supabase = require("../config/db");

        // 1. Fetch order details
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("*")
            .eq("order_id", orderId)
            .single();

        if (orderError || !order) {
            console.error(`❌ Order not found or error fetching order: ${orderError?.message}`);
            return null;
        }

        // 2. Fetch user details
        const { data: user } = await supabase
            .from("users")
            .select("name, email")
            .eq("user_id", order.user_id)
            .single();

        let userName = "Valued Customer";
        let userEmail = user?.email;
        if (user) {
            userName = user.name || userName;
            userEmail = user.email || userEmail;
        }

        if (!userEmail) {
            console.warn(`⚠️ No email found for user ID: ${order.user_id}, skipping email.`);
            return null;
        }

        // 3. Fetch order items with product details
        const { data: orderItems, error: itemsError } = await supabase
            .from("order_items")
            .select("*, products(product_name)")
            .eq("order_id", orderId);

        let itemsWithDetails = [];
        if (orderItems && orderItems.length > 0) {
            itemsWithDetails = orderItems.map(item => ({
                product_name: item.products ? item.products.product_name : "iMac Mobile Device",
                quantity: item.quantity,
                price: item.price
            }));
        }

        // 4. Generate email template & subject
        const { getOrderConfirmationEmailTemplate } = require("./emailTemplates");
        const emailHtml = getOrderConfirmationEmailTemplate(userName, order, itemsWithDetails);
        const emailSubject = `Order Request Received #${order.order_id} - iMac Mobile System`;
        const emailText = `Thank you for your order request! We have received your order request (Order ID #${order.order_id}). Please note that approval is currently pending. Total Amount: $${Number(order.total_amount).toFixed(2)}. Delivery Address: ${order.delivery_address}.`;

        // 5. Send email
        const info = await sendEmail(userEmail, emailSubject, emailText, emailHtml);
        console.log(`✅ Order confirmation email sent to ${userEmail} for Order #${order.order_id} (Status: ${order.payment_status})`);
        return info;
    } catch (error) {
        console.error("❌ Error sending order confirmation email helper:", error);
        return null;
    }
};

const sendOrderApprovedEmail = async (orderId) => {
    try {
        const supabase = require("../config/db");

        // 1. Fetch order details
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("*")
            .eq("order_id", orderId)
            .single();

        if (orderError || !order) {
            console.error(`❌ Order not found or error fetching order: ${orderError?.message}`);
            return null;
        }

        // 2. Fetch user details
        const { data: user } = await supabase
            .from("users")
            .select("name, email")
            .eq("user_id", order.user_id)
            .single();

        let userName = "Valued Customer";
        let userEmail = user?.email;
        if (user) {
            userName = user.name || userName;
            userEmail = user.email || userEmail;
        }

        if (!userEmail) {
            console.warn(`⚠️ No email found for user ID: ${order.user_id}, skipping email.`);
            return null;
        }

        // 3. Fetch order items with product details
        const { data: orderItems, error: itemsError } = await supabase
            .from("order_items")
            .select("*, products(product_name)")
            .eq("order_id", orderId);

        let itemsWithDetails = [];
        if (orderItems && orderItems.length > 0) {
            itemsWithDetails = orderItems.map(item => ({
                product_name: item.products ? item.products.product_name : "iMac Mobile Device",
                quantity: item.quantity,
                price: item.price
            }));
        }

        // 4. Generate email template & subject
        const { getOrderApprovedEmailTemplate } = require("./emailTemplates");
        const emailHtml = getOrderApprovedEmailTemplate(userName, order, itemsWithDetails);
        const emailSubject = `Order Approved #${order.order_id} - iMac Mobile System`;
        const emailText = `Your order #${order.order_id} has been approved by our sales manager and is now being prepared for delivery. Total Amount: Rs ${Number(order.total_amount || 0).toLocaleString()}.`;

        // 5. Send email
        const info = await sendEmail(userEmail, emailSubject, emailText, emailHtml);
        console.log(`✅ Order approved email sent to ${userEmail} for Order #${order.order_id}`);
        return info;
    } catch (error) {
        console.error("❌ Error sending order approved email helper:", error);
        return null;
    }
};

const sendOrderHandedToDeliveryEmail = async (orderId) => {
    try {
        const supabase = require("../config/db");

        // 1. Fetch order details
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("*")
            .eq("order_id", orderId)
            .single();

        if (orderError || !order) {
            console.error(`❌ Order not found or error fetching order: ${orderError?.message}`);
            return null;
        }

        // 2. Fetch user details
        const { data: user } = await supabase
            .from("users")
            .select("name, email")
            .eq("user_id", order.user_id)
            .single();

        let userName = "Valued Customer";
        let userEmail = user?.email;
        if (user) {
            userName = user.name || userName;
            userEmail = user.email || userEmail;
        }

        if (!userEmail) {
            console.warn(`⚠️ No email found for user ID: ${order.user_id}, skipping email.`);
            return null;
        }

        // 3. Fetch order items with product details
        const { data: orderItems, error: itemsError } = await supabase
            .from("order_items")
            .select("*, products(product_name)")
            .eq("order_id", orderId);

        let itemsWithDetails = [];
        if (orderItems && orderItems.length > 0) {
            itemsWithDetails = orderItems.map(item => ({
                product_name: item.products ? item.products.product_name : "iMac Mobile Device",
                quantity: item.quantity,
                price: item.price
            }));
        }

        // 4. Generate email template & subject
        const { getOrderHandedToDeliveryEmailTemplate } = require("./emailTemplates");
        const emailHtml = getOrderHandedToDeliveryEmailTemplate(userName, order, itemsWithDetails);
        const emailSubject = `Your Order #${order.order_id.substring(0, 8)} Has Been Handed to Courier - iMac Mobile`;
        const emailText = `Your order #${order.order_id} has been handed over to our delivery partner. Total Amount: Rs ${Number(order.total_amount || 0).toLocaleString()}.`;

        // 5. Send email
        const info = await sendEmail(userEmail, emailSubject, emailText, emailHtml);
        console.log(`✅ Order handed to delivery email sent to ${userEmail} for Order #${order.order_id}`);
        return info;
    } catch (error) {
        console.error("❌ Error sending handed to delivery email helper:", error);
        return null;
    }
};

const sendPasswordUpdatedEmail = async (userEmail, userName) => {
    try {
        const { getPasswordUpdatedEmailTemplate } = require("./emailTemplates");
        const emailHtml = getPasswordUpdatedEmailTemplate(userName);
        const emailSubject = "Security Alert: Password Updated - iMac Mobile System";
        const emailText = `Hello ${userName}, this email is to confirm that the password for your iMac Mobile System account has been updated successfully.`;

        const info = await sendEmail(userEmail, emailSubject, emailText, emailHtml);
        console.log(`✅ Password updated security email sent to ${userEmail}`);
        return info;
    } catch (error) {
        console.error("❌ Error sending password updated email helper:", error);
        return null;
    }
};

const sendPasswordResetEmail = async (userEmail, userName, resetLink) => {
    try {
        const { getPasswordResetEmailTemplate } = require("./emailTemplates");
        const emailHtml = getPasswordResetEmailTemplate(userName, resetLink);
        const emailSubject = "Reset your password - iMac Mobile System";
        const emailText = `Hello ${userName}, we received a request to reset your password. Click the following link to reset it: ${resetLink}`;

        const info = await sendEmail(userEmail, emailSubject, emailText, emailHtml);
        console.log(`✅ Password reset email sent to ${userEmail}`);
        return info;
    } catch (error) {
        console.error("❌ Error sending password reset email helper:", error);
        return null;
    }
};

module.exports = {
    sendEmail,
    sendOrderConfirmationEmail,
    sendOrderApprovedEmail,
    sendOrderHandedToDeliveryEmail,
    sendPasswordUpdatedEmail,
    sendPasswordResetEmail,
};
