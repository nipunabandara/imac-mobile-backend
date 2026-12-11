const supabase = require("./config/db");

const faqs = [
    {
        question: "What is your warranty policy?",
        answer: "All smartphones and devices purchased from iMac Mobile come with a 1-year official manufacturer warranty. Proof of purchase or invoice is required to claim warranty.",
        keyword: "warranty,guarantee,claim,period,duration,coverage"
    },
    {
        question: "What is your return and refund policy?",
        answer: "We offer a 7-day return and exchange policy for unopened or defective products. Proof of purchase is required. Refunds are processed via original payment method.",
        keyword: "return,refund,exchange,money back,policy,defective,damaged"
    },
    {
        question: "What are your delivery options and charges?",
        answer: "We provide islandwide delivery across Sri Lanka. Standard delivery takes 2 to 4 business days with a standard delivery fee of Rs. 200. Cash on Delivery is available.",
        keyword: "delivery,shipping,ship,courier,fee,charge,cost,time,days,islandwide,cod"
    },
    {
        question: "What payment methods do you accept?",
        answer: "We accept Visa, Mastercard, Credit/Debit cards, Cash on Delivery (COD), and monthly installment plans. All online transactions are processed securely.",
        keyword: "payment,pay,card,visa,mastercard,cod,credit card,debit card,installment"
    },
    {
        question: "Where is your store located and what are the opening hours?",
        answer: "iMac Mobile store is located at No. 29, Market, Wariyapola. Operating hours: Monday - Friday: 9:00 AM - 6:00 PM, Saturday: 10:00 AM - 4:00 PM.",
        keyword: "location,address,store,shop,where,wariyapola,market,opening hours,hours,time,open,close,days"
    },
    {
        question: "How can I contact customer support?",
        answer: "You can reach our customer support team by calling 070 716 76 73 or via email at support@imacmobile.com.",
        keyword: "contact,phone,number,email,hotline,support,help,customer service,call"
    },
    {
        question: "Do you offer phone repair and maintenance services?",
        answer: "Yes! We provide professional repair services including screen replacement, battery replacement, software troubleshooting, and hardware inspection.",
        keyword: "repair,fix,screen replacement,battery replacement,service,maintenance"
    },
    {
        question: "Do you offer easy payment or installment options?",
        answer: "Yes, we support credit card installment plans and flexible payment solutions. Contact our sales team or visit checkout for details.",
        keyword: "installment,monthly,easy payment,koko,credit card installment,plan"
    }
];

async function seedFAQs() {
    console.log("Updating chatbot FAQs in Supabase chatbot_faq table with real store data...");
    for (const faq of faqs) {
        const { data: existing } = await supabase
            .from("chatbot_faq")
            .select("faq_id")
            .eq("question", faq.question);

        if (!existing || existing.length === 0) {
            const { data, error } = await supabase
                .from("chatbot_faq")
                .insert([{
                    question: faq.question,
                    answer: faq.answer,
                    keyword: faq.keyword,
                    created_at: new Date().toISOString()
                }])
                .select();

            if (error) {
                console.error(`Failed to insert '${faq.question}':`, error.message);
            } else {
                console.log(`✅ Seeded: ${faq.question}`);
            }
        } else {
            // Update existing FAQ answer and keyword
            const { error: updateErr } = await supabase
                .from("chatbot_faq")
                .update({
                    answer: faq.answer,
                    keyword: faq.keyword
                })
                .eq("faq_id", existing[0].faq_id);

            if (updateErr) {
                console.error(`Failed to update '${faq.question}':`, updateErr.message);
            } else {
                console.log(`🔄 Updated: ${faq.question}`);
            }
        }
    }
    console.log("Update finished.");
    process.exit(0);
}

seedFAQs().catch(err => {
    console.error("Seed error:", err);
    process.exit(1);
});
