
import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
    },
    serial: {
      type: String,
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["stock", "release"],
      default: "stock",
      lowercase: true,
      required: true,
    },
    location: {
      type: String,
      trim: true,
      default: "Corporate",
    },
    create_at: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
    release_date: {
      type: Date,
      default: null,
    },
    warranty: {
      type: String,
      trim: true,
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    versionKey: false,
  }
);

const Item = mongoose.model("Item", itemSchema);

export default Item;
