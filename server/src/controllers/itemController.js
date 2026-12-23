
import Item from "../models/Item.js";
import mongoose from "mongoose";

// GET /items
export const getItems = async (req, res) => {
  try {
    const { search = "", name, brand, location, status } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      query.$or = [
        { name: regex },
        { serial: regex },
        { brand: regex },
        { location: regex },
      ];
    }

    if (name) query.name = new RegExp(name, "i");
    if (brand) query.brand = new RegExp(brand, "i");
    if (location) query.location = new RegExp(location, "i");
    if (status && ["stock", "release"].includes(status.toLowerCase())) {
      query.status = status.toLowerCase();
    }

    const items = await Item.find(query).sort({
      create_at: -1,
      _id: -1,
    });

    res.status(200).json(items);
  } catch (error) {
    console.error("Get inventory items error:", error);
    res.status(500).json({
      message: "Failed to retrieve inventory items",
    });
  }
};

// POST /items
export const createItem = async (req, res) => {

  try {
    const {
      name,
      serial,
      brand,
      status,
      location,
      warranty,
      remarks,
    } = req.body;

    if (
      !name?.trim() 
    ) {
      return res.status(400).json({
        message: "Name is required",
      });
    }


    const item = await Item.create({
      name,
      serial,
      brand,
      status: status || "stock",
      location: location?.trim() || "Corporate",
      warranty: warranty,
      remarks: remarks || "",
    });

    res.status(201).json({
      message: "Inventory item created successfully",
      item,
    });
  } catch (error) {
    console.error("Create inventory item error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This serial number already exists",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: "Failed to create inventory item",
    });
  }
};

// PUT /items/:id
export const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      serial,
      brand,
      status,
      location,
      warranty,
      remarks,
    } = req.body;

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({
        message: "Inventory item not found",
      });
    }

    // Validate required fields
    if (
      !name?.trim() ||
      !location?.trim()
    ) {
      return res.status(400).json({
        message: "Valid name, serial, brand, and warranty are required",
      });
    }

    // Validate status
    const normalizedStatus = (status || item.status || "stock").toLowerCase();

    if (!["stock", "release"].includes(normalizedStatus)) {
      return res.status(400).json({
        message: "Status must be stock or release",
      });
    }

    

    item.name = name.trim();
    item.serial = serial.trim();
    item.brand = brand.trim();
    item.status = normalizedStatus;
    item.location = location?.trim() || "Corporate";
    item.warranty = warranty;
    item.remarks = remarks?.trim() || "";

    await item.save();

    return res.status(200).json({
      message: "Inventory item updated successfully",
      item,
    });
  } catch (error) {
    console.error("Update inventory item error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This serial number already exists",
      });
    }

    return res.status(500).json({
      message: "Failed to update inventory item",
    });
  }
};

// DELETE /items/:id
export const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;

    const item = await Item.findByIdAndDelete(id);

    if (!item) {
      return res.status(404).json({
        message: "Inventory item not found",
      });
    }

    return res.status(200).json({
      message: "Inventory item deleted successfully",
      item,
    });
  } catch (error) {
    console.error("Delete inventory item error:", error);

    return res.status(500).json({
      message: "Failed to delete inventory item",
    });
  }
};
export const bulkReleaseItems = async (req, res) => {
  try {
    const { itemIds, location } = req.body;
    

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return res.status(400).json({
        message: "Please select at least one item.",
      });
    }

    if (itemIds.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        message: "One or more item IDs are invalid.",
      });
    }

    if (new Set(itemIds).size !== itemIds.length) {
      return res.status(400).json({
        message: "Duplicate items were provided.",
      });
    }

    if (typeof location !== "string" || !location.trim()) {
      return res.status(400).json({
        message: "Release location is required.",
      });
    }
     
    // Verify that every selected item exists and is in stock.
    const selectedItems = await Item.find({
      _id: { $in: itemIds },
    });

    if (selectedItems.length !== itemIds.length) {
      return res.status(404).json({
        message: "One or more selected items were not found.",
      });
    }

    const unavailableItems = selectedItems.filter(
      (item) => item.status?.toLowerCase() !== "stock"
    );

    if (unavailableItems.length > 0) {
      return res.status(409).json({
        message:
          "Some selected items are no longer in stock. Refresh and review the cart.",
      });
    }

    const releaseDate = new Date();

    const result = await Item.updateMany(
      {
        _id: { $in: itemIds },
        status: "stock",
      },
      {
        $set: {
          status: "release",
          location: location.trim(),
          release_date: releaseDate,
        },
      }
    );

    if (result.modifiedCount !== itemIds.length) {
      return res.status(409).json({
        message:
          "Not all items could be released. Refresh the inventory and verify their statuses.",
        modifiedCount: result.modifiedCount,
      });
    }

    return res.status(200).json({
      message: "Items released successfully.",
      releasedCount: result.modifiedCount,
      release_date: releaseDate,
      location: location.trim(),
    });
  } catch (error) {
    console.error("Bulk release error:", error);

    return res.status(500).json({
      message: "An error occurred while releasing items.",
    });
  }
};
