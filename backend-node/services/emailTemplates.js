/**
 * Generates the HTML template for account verification
 * @param {string} userName - The name of the registered user
 * @param {string} verificationLink - The link to verify the account
 * @returns {string} HTML string
 */
const getVerificationEmailTemplate = (userName, verificationLink) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify your account - iMac Mobile System</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                background-color: #f5f5f7;
                color: #1d1d1f;
                margin: 0;
                padding: 0;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background: #ffffff;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                overflow: hidden;
                border: 1px solid #e5e5ea;
            }
            .header {
                background: linear-gradient(135deg, #0071e3, #1d1d1f);
                padding: 30px 20px;
                text-align: center;
            }
            .header h1 {
                color: #ffffff;
                margin: 0;
                font-size: 24px;
                font-weight: 600;
                letter-spacing: -0.5px;
            }
            .content {
                padding: 40px 35px;
                line-height: 1.6;
            }
            .greeting {
                font-size: 20px;
                font-weight: 600;
                margin-top: 0;
                margin-bottom: 20px;
                color: #1d1d1f;
            }
            .message {
                font-size: 16px;
                color: #515154;
                margin-bottom: 30px;
            }
            .btn-container {
                text-align: center;
                margin: 35px 0;
            }
            .btn-verify {
                background-color: #0071e3;
                color: #ffffff !important;
                text-decoration: none;
                padding: 14px 30px;
                border-radius: 8px;
                font-size: 16px;
                font-weight: 500;
                display: inline-block;
                box-shadow: 0 4px 8px rgba(0, 113, 227, 0.3);
                transition: background-color 0.2s ease;
            }
            .btn-verify:hover {
                background-color: #0077ed;
            }
            .fallback-link {
                background-color: #f5f5f7;
                border-radius: 6px;
                padding: 15px;
                font-size: 13px;
                word-break: break-all;
                color: #86868b;
                border: 1px solid #e5e5ea;
            }
            .fallback-link a {
                color: #0071e3;
                text-decoration: none;
            }
            .footer {
                background-color: #f5f5f7;
                padding: 25px 20px;
                text-align: center;
                font-size: 12px;
                color: #86868b;
                border-top: 1px solid #e5e5ea;
            }
            .footer p {
                margin: 5px 0;
            }
            .divider {
                height: 1px;
                background-color: #e5e5ea;
                margin: 25px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>iMac Mobile System</h1>
            </div>
            <div class="content">
                <p class="greeting">Hello ${userName},</p>
                <p class="message">
                    Welcome to iMac Mobile! We're excited to have you join us. Before you can start using your account, we need to verify your email address.
                </p>
                <div class="btn-container">
                    <a href="${verificationLink}" class="btn-verify" target="_blank">Verify My Account</a>
                </div>
                <p class="message" style="margin-bottom: 10px;">
                    This link will expire in <strong>1 hour</strong>. If the button above doesn't work, copy and paste the URL below into your web browser:
                </p>
                <div class="fallback-link">
                    <a href="${verificationLink}" target="_blank">${verificationLink}</a>
                </div>
                <div class="divider"></div>
                <p class="message" style="font-size: 14px; margin-bottom: 0;">
                    If you did not create an account on our website, you can safely ignore this email.
                </p>
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} iMac Mobile System. All rights reserved.</p>
                <p>This is an automated message, please do not reply directly to this email.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

/**
 * Generates the HTML template for order confirmation
 * @param {string} userName - The name of the customer
 * @param {object} order - The order details
 * @param {array} itemsWithDetails - The list of ordered items with product details
 * @returns {string} HTML string
 */
const getOrderConfirmationEmailTemplate = (userName, order, itemsWithDetails) => {
    const orderDate = new Date(order.created_at || new Date()).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const itemsListHtml = itemsWithDetails.map(item => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #e5e5ea;">
                <div style="font-weight: 600; color: #1d1d1f;">${item.product_name}</div>
                <div style="font-size: 13px; color: #86868b;">Qty: ${item.quantity} × $${Number(item.price).toFixed(2)}</div>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #e5e5ea; text-align: right; font-weight: 600; color: #1d1d1f; vertical-align: middle;">
                $${(item.quantity * item.price).toFixed(2)}
            </td>
        </tr>
    `).join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Request Received - iMac Mobile System</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                background-color: #f5f5f7;
                color: #1d1d1f;
                margin: 0;
                padding: 0;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background: #ffffff;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                overflow: hidden;
                border: 1px solid #e5e5ea;
            }
            .header {
                background: linear-gradient(135deg, #0071e3, #1d1d1f);
                padding: 30px 20px;
                text-align: center;
            }
            .header h1 {
                color: #ffffff;
                margin: 0;
                font-size: 24px;
                font-weight: 600;
                letter-spacing: -0.5px;
            }
            .content {
                padding: 40px 35px;
                line-height: 1.6;
            }
            .greeting {
                font-size: 20px;
                font-weight: 600;
                margin-top: 0;
                margin-bottom: 10px;
                color: #1d1d1f;
            }
            .message {
                font-size: 16px;
                color: #515154;
                margin-bottom: 25px;
            }
            .info-card {
                background-color: #f5f5f7;
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 25px;
                border: 1px solid #e5e5ea;
            }
            .info-grid {
                width: 100%;
                border-collapse: collapse;
            }
            .info-label {
                font-size: 13px;
                color: #86868b;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                padding-bottom: 4px;
            }
            .info-value {
                font-size: 15px;
                font-weight: 600;
                color: #1d1d1f;
                padding-bottom: 15px;
            }
            .items-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 15px;
            }
            .items-table th {
                text-align: left;
                padding: 10px 12px;
                background-color: #f5f5f7;
                color: #86868b;
                font-size: 13px;
                font-weight: 600;
                text-transform: uppercase;
                border-bottom: 1px solid #e5e5ea;
            }
            .total-row td {
                padding: 20px 12px 10px 12px;
                font-size: 18px;
                font-weight: 700;
                color: #1d1d1f;
            }
            .footer {
                background-color: #f5f5f7;
                padding: 25px 20px;
                text-align: center;
                font-size: 12px;
                color: #86868b;
                border-top: 1px solid #e5e5ea;
            }
            .footer p {
                margin: 5px 0;
            }
            .divider {
                height: 1px;
                background-color: #e5e5ea;
                margin: 25px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>iMac Mobile System</h1>
            </div>
            <div class="content">
                <p class="greeting">Thank you for your order request, ${userName}!</p>
                <p class="message">
                    We have successfully received your order request. Please note that your order is currently <strong>pending approval</strong> from our sales team. We will review your request shortly and notify you once it is approved.
                </p>
                
                <div style="background-color: #fff8e6; border: 1px solid #ffe0b2; border-radius: 8px; padding: 15px; margin-bottom: 25px; color: #b78103; font-size: 14px; line-height: 1.5;">
                    <strong>⏳ Approval Pending:</strong> Your order request has been logged and is awaiting sales manager review. You will receive an email update as soon as your order is approved.
                </div>
                
                <div class="info-card">
                    <table class="info-grid">
                        <tr>
                            <td class="info-label" width="50%">Order ID</td>
                            <td class="info-label" width="50%">Date Ordered</td>
                        </tr>
                        <tr>
                            <td class="info-value">#${order.order_id}</td>
                            <td class="info-value">${orderDate}</td>
                        </tr>
                        <tr>
                            <td class="info-label">Payment Method</td>
                            <td class="info-label">Payment Status</td>
                        </tr>
                        <tr>
                            <td class="info-value" style="text-transform: capitalize;">${order.payment_method}</td>
                            <td class="info-value" style="text-transform: capitalize;">${order.payment_status || 'pending'}</td>
                        </tr>
                    </table>
                </div>

                <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 10px; color: #1d1d1f;">Items Ordered</h3>
                <table class="items-table">
                    <thead>
                        <tr>
                            <th width="70%">Item Description</th>
                            <th width="30%" style="text-align: right;">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsListHtml}
                        <tr class="total-row">
                            <td style="text-align: right; font-weight: 600;">Total Amount:</td>
                            <td style="text-align: right; color: #0071e3;">$${Number(order.total_amount).toFixed(2)}</td>
                        </tr>
                    </tbody>
                </table>

                <div class="divider"></div>

                <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 10px; color: #1d1d1f;">Delivery Information</h3>
                <div class="info-card" style="margin-bottom: 0;">
                    <p style="margin: 0 0 8px 0; font-size: 15px; color: #515154; line-height: 1.5;">
                        <strong>Address:</strong><br>
                        ${order.delivery_address ? order.delivery_address.replace(/\n/g, '<br>') : ''}
                    </p>
                    <p style="margin: 0; font-size: 15px; color: #515154;">
                        <strong>Phone:</strong> ${order.customer_phone}
                    </p>
                </div>
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} iMac Mobile System. All rights reserved.</p>
                <p>If you have any questions about your order, please contact our support team.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

module.exports = {
    getVerificationEmailTemplate,
    getOrderConfirmationEmailTemplate,
};

/**
 * Generates the HTML template for order approval
 * @param {string} userName - The name of the customer
 * @param {object} order - The order details
 * @param {array} itemsWithDetails - The list of ordered items with product details
 * @returns {string} HTML string
 */
const getOrderApprovedEmailTemplate = (userName, order, itemsWithDetails) => {
    const orderDate = new Date(order.created_at || new Date()).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const itemsListHtml = itemsWithDetails.map(item => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #e5e5ea;">
                <div style="font-weight: 600; color: #1d1d1f;">${item.product_name}</div>
                <div style="font-size: 13px; color: #86868b;">Qty: ${item.quantity} × $${Number(item.price).toFixed(2)}</div>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #e5e5ea; text-align: right; font-weight: 600; color: #1d1d1f; vertical-align: middle;">
                $${(item.quantity * item.price).toFixed(2)}
            </td>
        </tr>
    `).join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Approved - iMac Mobile System</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                background-color: #f5f5f7;
                color: #1d1d1f;
                margin: 0;
                padding: 0;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background: #ffffff;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                overflow: hidden;
                border: 1px solid #e5e5ea;
            }
            .header {
                background: linear-gradient(135deg, #0071e3, #1d1d1f);
                padding: 30px 20px;
                text-align: center;
            }
            .header h1 {
                color: #ffffff;
                margin: 0;
                font-size: 24px;
                font-weight: 600;
                letter-spacing: -0.5px;
            }
            .content {
                padding: 40px 35px;
                line-height: 1.6;
            }
            .greeting {
                font-size: 20px;
                font-weight: 600;
                margin-top: 0;
                margin-bottom: 10px;
                color: #1d1d1f;
            }
            .message {
                font-size: 16px;
                color: #515154;
                margin-bottom: 25px;
            }
            .info-card {
                background-color: #f5f5f7;
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 25px;
                border: 1px solid #e5e5ea;
            }
            .info-grid {
                width: 100%;
                border-collapse: collapse;
            }
            .info-label {
                font-size: 13px;
                color: #86868b;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                padding-bottom: 4px;
            }
            .info-value {
                font-size: 15px;
                font-weight: 600;
                color: #1d1d1f;
                padding-bottom: 15px;
            }
            .items-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 15px;
            }
            .items-table th {
                text-align: left;
                padding: 10px 12px;
                background-color: #f5f5f7;
                color: #86868b;
                font-size: 13px;
                font-weight: 600;
                text-transform: uppercase;
                border-bottom: 1px solid #e5e5ea;
            }
            .total-row td {
                padding: 20px 12px 10px 12px;
                font-size: 18px;
                font-weight: 700;
                color: #1d1d1f;
            }
            .footer {
                background-color: #f5f5f7;
                padding: 25px 20px;
                text-align: center;
                font-size: 12px;
                color: #86868b;
                border-top: 1px solid #e5e5ea;
            }
            .footer p {
                margin: 5px 0;
            }
            .divider {
                height: 1px;
                background-color: #e5e5ea;
                margin: 25px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>iMac Mobile System</h1>
            </div>
            <div class="content">
                <p class="greeting">Good news, ${userName}!</p>
                <p class="message" style="font-weight: 500; color: #1d1d1f;">
                    Your order has been approved by our sales manager and is now being prepared for delivery.
                </p>
                
                <div class="info-card">
                    <table class="info-grid">
                        <tr>
                            <td class="info-label" width="50%">Order ID</td>
                            <td class="info-label" width="50%">Date Ordered</td>
                        </tr>
                        <tr>
                            <td class="info-value">#${order.order_id}</td>
                            <td class="info-value">${orderDate}</td>
                        </tr>
                        <tr>
                            <td class="info-label">Payment Method</td>
                            <td class="info-label">Payment Status</td>
                        </tr>
                        <tr>
                            <td class="info-value" style="text-transform: capitalize;">${order.payment_method}</td>
                            <td class="info-value" style="text-transform: capitalize;">${order.payment_status || 'pending'}</td>
                        </tr>
                    </table>
                </div>

                <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 10px; color: #1d1d1f;">Items in Your Order</h3>
                <table class="items-table">
                    <thead>
                        <tr>
                            <th width="70%">Item Description</th>
                            <th width="30%" style="text-align: right;">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsListHtml}
                        <tr class="total-row">
                            <td style="text-align: right; font-weight: 600;">Total Amount:</td>
                            <td style="text-align: right; color: #0071e3;">$${Number(order.total_amount).toFixed(2)}</td>
                        </tr>
                    </tbody>
                </table>

                <div class="divider"></div>

                <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 10px; color: #1d1d1f;">Delivery Information</h3>
                <div class="info-card" style="margin-bottom: 0;">
                    <p style="margin: 0 0 8px 0; font-size: 15px; color: #515154; line-height: 1.5;">
                        <strong>Address:</strong><br>
                        ${order.delivery_address ? order.delivery_address.replace(/\n/g, '<br>') : ''}
                    </p>
                    <p style="margin: 0; font-size: 15px; color: #515154;">
                        <strong>Phone:</strong> ${order.customer_phone}
                    </p>
                </div>
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} iMac Mobile System. All rights reserved.</p>
                <p>If you have any questions about your order, please contact our support team.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

const getOrderHandedToDeliveryEmailTemplate = (userName, order, itemsWithDetails) => {
    const orderDate = new Date(order.created_at || new Date()).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const itemsListHtml = itemsWithDetails.map(item => `
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #e5e5ea;">
                <div style="font-weight: 600; color: #1d1d1f;">${item.product_name}</div>
                <div style="font-size: 13px; color: #86868b;">Qty: ${item.quantity} × Rs ${Number(item.price).toLocaleString()}</div>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #e5e5ea; text-align: right; font-weight: 600; color: #1d1d1f; vertical-align: middle;">
                Rs ${(item.quantity * item.price).toLocaleString()}
            </td>
        </tr>
    `).join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Dispatched - Handed to Delivery - iMac Mobile System</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                background-color: #f5f5f7;
                margin: 0;
                padding: 0;
                color: #1d1d1f;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background-color: #ffffff;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
            }
            .header {
                background: linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);
                color: #ffffff;
                padding: 30px;
                text-align: center;
            }
            .content {
                padding: 40px 30px;
            }
            .order-details-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
                background-color: #fafafa;
                border-radius: 8px;
                padding: 10px;
            }
            .footer {
                background-color: #f5f5f7;
                padding: 20px;
                text-align: center;
                font-size: 12px;
                color: #86868b;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1 style="margin: 0; font-size: 24px; font-weight: 700;">🚚 Order Handed to Courier</h1>
            </div>
            <div class="content">
                <p>Hello <strong>${userName}</strong>,</p>
                <p>Great news! Your order <strong>#${order.order_id.substring(0, 8)}</strong> has been handed over to our third-party delivery partner and is on its way to you.</p>
                
                <h3 style="font-size: 18px; font-weight: 600; margin-top: 30px; margin-bottom: 10px; color: #1d1d1f;">Order Summary</h3>
                <table class="order-details-table">
                    <thead>
                        <tr style="border-bottom: 1px solid #e5e5ea; text-align: left;">
                            <th style="padding: 12px; color: #86868b; font-weight: 600;">Items</th>
                            <th style="padding: 12px; color: #86868b; font-weight: 600; text-align: right;">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsListHtml}
                        <tr>
                            <td style="padding: 12px; font-weight: 700; color: #1d1d1f;">Total Amount Paid</td>
                            <td style="padding: 12px; font-weight: 700; color: #1d4ed8; text-align: right;">Rs ${Number(order.total_amount).toLocaleString()}</td>
                        </tr>
                    </tbody>
                </table>

                <h3 style="font-size: 18px; font-weight: 600; margin-top: 30px; margin-bottom: 10px; color: #1d1d1f;">Delivery Information</h3>
                <div style="background-color: #f5f5f7; padding: 15px; border-radius: 8px; border: 1px solid #e5e5ea;">
                    <p style="margin: 0 0 8px 0; font-size: 14px; color: #515154; line-height: 1.5;">
                        <strong>Address:</strong><br>
                        ${order.delivery_address ? order.delivery_address.replace(/\n/g, '<br>') : ''}
                    </p>
                    <p style="margin: 0; font-size: 14px; color: #515154;">
                        <strong>Phone:</strong> ${order.customer_phone}
                    </p>
                </div>
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} iMac Mobile System. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

/**
 * Generates the HTML template for password update notification
 * @param {string} userName - The name of the user
 * @returns {string} HTML string
 */
const getPasswordUpdatedEmailTemplate = (userName) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Updated - iMac Mobile System</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                background-color: #f5f5f7;
                color: #1d1d1f;
                margin: 0;
                padding: 0;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background: #ffffff;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                overflow: hidden;
                border: 1px solid #e5e5ea;
            }
            .header {
                background: linear-gradient(135deg, #e30000, #1d1d1f);
                padding: 30px 20px;
                text-align: center;
            }
            .header h1 {
                color: #ffffff;
                margin: 0;
                font-size: 24px;
                font-weight: 600;
                letter-spacing: -0.5px;
            }
            .content {
                padding: 40px 35px;
                line-height: 1.6;
            }
            .greeting {
                font-size: 20px;
                font-weight: 600;
                margin-top: 0;
                margin-bottom: 20px;
                color: #1d1d1f;
            }
            .message {
                font-size: 16px;
                color: #515154;
                margin-bottom: 30px;
            }
            .alert-box {
                background-color: #fff9f9;
                border-left: 4px solid #ff3b30;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }
            .alert-title {
                font-weight: 600;
                color: #ff3b30;
                margin-bottom: 5px;
                font-size: 15px;
            }
            .alert-desc {
                font-size: 14px;
                color: #515154;
                margin: 0;
            }
            .footer {
                background-color: #f5f5f7;
                padding: 25px 20px;
                text-align: center;
                font-size: 12px;
                color: #86868b;
                border-top: 1px solid #e5e5ea;
            }
            .footer p {
                margin: 5px 0;
            }
            .divider {
                height: 1px;
                background-color: #e5e5ea;
                margin: 25px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Security Notification</h1>
            </div>
            <div class="content">
                <p class="greeting">Hello ${userName},</p>
                <p class="message">
                    This email is to confirm that the password for your iMac Mobile System account has been updated successfully.
                </p>
                <div class="alert-box">
                    <p class="alert-title">Did not make this change?</p>
                    <p class="alert-desc">
                        If you did not change your password, please contact our support team immediately or reset your password to secure your account.
                    </p>
                </div>
                <div class="divider"></div>
                <p class="message" style="font-size: 14px; margin-bottom: 0;">
                    For security reasons, do not share your password or security details with anyone.
                </p>
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} iMac Mobile System. All rights reserved.</p>
                <p>This is an automated message, please do not reply directly to this email.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

/**
 * Generates the HTML template for password reset request
 * @param {string} userName - The name of the user
 * @param {string} resetLink - The secure link to reset the password
 * @returns {string} HTML string
 */
const getPasswordResetEmailTemplate = (userName, resetLink) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset your password - iMac Mobile System</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                background-color: #f5f5f7;
                color: #1d1d1f;
                margin: 0;
                padding: 0;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 40px auto;
                background: #ffffff;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
                overflow: hidden;
                border: 1px solid #e5e5ea;
            }
            .header {
                background: linear-gradient(135deg, #0071e3, #1d1d1f);
                padding: 30px 20px;
                text-align: center;
            }
            .header h1 {
                color: #ffffff;
                margin: 0;
                font-size: 24px;
                font-weight: 600;
                letter-spacing: -0.5px;
            }
            .content {
                padding: 40px 35px;
                line-height: 1.6;
            }
            .greeting {
                font-size: 20px;
                font-weight: 600;
                margin-top: 0;
                margin-bottom: 20px;
                color: #1d1d1f;
            }
            .message {
                font-size: 16px;
                color: #515154;
                margin-bottom: 30px;
            }
            .btn-container {
                text-align: center;
                margin: 35px 0;
            }
            .btn-verify {
                background-color: #0071e3;
                color: #ffffff !important;
                text-decoration: none;
                padding: 14px 30px;
                border-radius: 8px;
                font-size: 16px;
                font-weight: 500;
                display: inline-block;
                box-shadow: 0 4px 8px rgba(0, 113, 227, 0.3);
                transition: background-color 0.2s ease;
            }
            .btn-verify:hover {
                background-color: #0077ed;
            }
            .fallback-link {
                background-color: #f5f5f7;
                border-radius: 6px;
                padding: 15px;
                font-size: 13px;
                word-break: break-all;
                color: #86868b;
                border: 1px solid #e5e5ea;
            }
            .fallback-link a {
                color: #0071e3;
                text-decoration: none;
            }
            .footer {
                background-color: #f5f5f7;
                padding: 25px 20px;
                text-align: center;
                font-size: 12px;
                color: #86868b;
                border-top: 1px solid #e5e5ea;
            }
            .footer p {
                margin: 5px 0;
            }
            .divider {
                height: 1px;
                background-color: #e5e5ea;
                margin: 25px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>iMac Mobile System</h1>
            </div>
            <div class="content">
                <p class="greeting">Hello ${userName},</p>
                <p class="message">
                    We received a request to reset your password for your iMac Mobile System account. Click the button below to reset it:
                </p>
                <div class="btn-container">
                    <a href="${resetLink}" class="btn-verify" target="_blank">Reset Password</a>
                </div>
                <p class="message" style="margin-bottom: 10px;">
                    This link will expire in <strong>15 minutes</strong>. If you did not request a password reset, you can safely ignore this email.
                </p>
                <div class="fallback-link">
                    <a href="${resetLink}" target="_blank">${resetLink}</a>
                </div>
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} iMac Mobile System. All rights reserved.</p>
                <p>This is an automated message, please do not reply directly to this email.</p>
            </div>
        </div>
    </body>
    </html>
    `;
};

module.exports = {
    getVerificationEmailTemplate,
    getOrderConfirmationEmailTemplate,
    getOrderApprovedEmailTemplate,
    getOrderHandedToDeliveryEmailTemplate,
    getPasswordUpdatedEmailTemplate,
    getPasswordResetEmailTemplate,
};
