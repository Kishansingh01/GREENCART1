import {v2 as cloudinary} from "cloudinary";
import Product from "../models/Product.js";
import redisClient from "../configs/redisClient.js";

// Add Product : api/product/add

// export const addProduct = async(req,res)=>{
//     try{
//         console.log("Cloudinary Config:", cloudinary.config());
//         console.log("BODY:", req.body);
//         console.log("FILES:", req.files);

//         let productData= JSON.parse(req.body.productData)
//         const images = req.files

//         let imagesUrl= await Promise.all(
//             images.map( async(item)=>{
//                 let result= await cloudinary.uploader.upload(item.path,
//                     {resource_type:'image'});
//                     return result.secure_url
//             })
//         )

//         await Product.create({...productData,image:imagesUrl})
//         res.json({success:true,message:"Product Added "})

//     }catch(error){
//        res.json({
//             success: false,
//             message: "Product not added",
//             error: error.message
//                 });

//     }

// }

export const addProduct = async (req, res) => {
  try {
    let productData = JSON.parse(req.body.productData);
    const images = req.files;

    let imagesUrl = await Promise.all(
      images.map(async (item) => {
        let result = await cloudinary.uploader.upload(item.path, { resource_type: "image" });
        return result.secure_url;
      })
    );

    await Product.create({ ...productData, image: imagesUrl });

    // ✅ Invalidate cache
    await redisClient.del("products:all");

    res.json({ success: true, message: "Product Added" });
  } catch (error) {
    res.json({ success: false, message: "Product not added", error: error.message });
  }
};


export const productList = async (req, res) => {
  try {
    const cacheKey = "products:all";

    // 1️⃣ Check Redis first
    const cachedProducts = await redisClient.get(cacheKey);
    if (cachedProducts) {
      console.log("Cache Hit");
      return res.json({ success: true, products: JSON.parse(cachedProducts) });
    }

    // 2️⃣ If cache miss → query DB
    console.log("Cache Miss");
    const products = await Product.find({});

    // 3️⃣ Save result to Redis
    await redisClient.set(cacheKey, JSON.stringify(products), { EX: 300 }); // cache for 5 mins

    res.json({ success: true, products });
  } catch (error) {
    res.json({
      success: false,
      message: "ProductList not added",
      error: error.message,
    });
  }
};




// Get Single Product : api/product/id
// export const productById = async(req,res)=>{
//     try{                                  
//         const {id}= req.body
//         const product= await Product.findById(id)
//         res.json({success:true,product})
//       }
//     catch(error){
//         res.json({
//          success: false,
//          message: "ProductID not added",
//          error: error.message
//                   });
//     }
// }
export const productById = async (req, res) => {
  try {
    const { id } = req.body;
    const cacheKey = `product:${id}`;

    // 1️⃣ Check Redis
    const cachedProduct = await redisClient.get(cacheKey);
    if (cachedProduct) {
      console.log("Cache Hit");
      return res.json({ success: true, product: JSON.parse(cachedProduct) });
    }

    // 2️⃣ DB query
    console.log("Cache Miss");
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    // 3️⃣ Save to Redis
    await redisClient.set(cacheKey, JSON.stringify(product), { EX: 300 });

    res.json({ success: true, product });
  } catch (error) {
    res.json({
      success: false,
      message: "ProductID not added",
      error: error.message,
    });
  }
};




// Change Product in Stock : /api/product/stock
// export const changeStock= async(req,res)=>{
//     try{
//         const {id,inStock} = req.body
//         await Product.findByIdAndUpdate(id,{inStock})
//         res.json({success:true,message:"Stock Updated.."})
//       } catch(error){
//          res.json({
//          success: false,
//          message: "Product ID not added",
//          error: error.message
//                   });
//       }
// }

export const changeStock = async (req, res) => {
  try {
    const { id, inStock } = req.body;

    // 1️⃣ Update the product in the database
    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      { inStock },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // 2️⃣ Invalidate Redis cache
    // Remove single product cache
    await redisClient.del(`product:${id}`);
    // Remove product list cache
    await redisClient.del("products:all");

    res.json({
      success: true,
      message: "Stock Updated and cache cleared",
      product: updatedProduct,
    });
  } catch (error) {
    res.json({
      success: false,
      message: "Could not update stock",
      error: error.message,
    });
  }
};
