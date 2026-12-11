const supabase = require("../config/db");

const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file provided" });
    }

    const file = req.file;
    // Sanitize filename to prevent issues
    const originalName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '');
    const fileName = `${Date.now()}-${originalName}`;
    const bucketName = "product-images";

    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (error) {
      console.error("Supabase Storage error:", error);
      return res.status(500).json({ message: "Failed to upload image to storage", error: error.message });
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    res.status(200).json({
      message: "Image uploaded successfully",
      url: urlData.publicUrl
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ message: "Server error during upload", error: error.message });
  }
};

module.exports = { uploadImage };
