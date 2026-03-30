
// import User from "../models/User.js"
// // Update User CartData : /api/cart/update

// export const updateCart = async (req,res)=>{
//     try{
//         const {userId,cartItems}= req.body
//         await User.findByIdAndUpdate(userId,{cartItems})
//         res.json({success:true, message:"Cart Updated"})
//       }

//     catch(error){
//          res.json({
//             success: false,
//             message: "Product not added",
//             error: error.message
//                 });
//     }
// }
import User from "../models/User.js";
import redisClient from "../configs/redisClient.js";

// Update User CartData : /api/cart/update

export const updateCart = async (req, res) => {
  try {
    const { userId, cartItems } = req.body;

    const cartKey = `cart:${userId}`;

    // Save cart in Redis
    await redisClient.set(cartKey, JSON.stringify(cartItems), { EX: 3600 });
    console.log("Cart stored in Redis:", cartKey);

    // Check if Redis saved it
    const redisData = await redisClient.get(cartKey);
    console.log("Redis Value:", redisData);

    // Save cart in database
    await User.findByIdAndUpdate(userId, { cartItems });
    console.log("Cart stored in MongoDB");

    res.json({ success: true, message: "Cart Updated" });

  } catch (error) {
    console.error("Error updating cart:", error);
    res.json({
      success: false,
      message: "Cart not updated",
      error: error.message
    });
  }
};