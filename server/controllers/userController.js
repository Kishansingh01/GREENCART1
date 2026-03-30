
// // Register User: /api/user/register

// import User from "../models/User.js";
// import bcrypt from 'bcryptjs';
// import jwt from "jsonwebtoken";

// export const register = async (req,res)=>{
//     try{ 
//         const {name,email,password}=req.body;

//         if(!name || !email || !password){
//             return res.json({success:false, message:"Missing Details"})
//         }

//         const existingUser= await User.findOne({email})

//         if(existingUser)
//             return res.json({success:false,message:'User already exists'})

//         const hashedPassword= await bcrypt.hash(password,10)

//         const user=await User.create({name,email,password:hashedPassword})

//         const token= jwt.sign({ id:user._id},process.env.JWT_SECRET,{expiresIn:'7D'});
//         res.cookie('token',token,
//             {httpOnly:true, // Prevent javascript to prevent cookie
//             secure: process.env.NODE_ENV === 'production',// Use secure cookie in production
//             sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict', // CSRF protection
//             maxAge: 7 * 24 *60* 60 *100, // Cookie expiration time
//         })
//         return res.json({success:true,user:{_id: user._id,email:user.email, name:user.name}})
//      } 
//     catch(error){
//         console.log(error.message);
//         res.json({success:false,message:error.message});
//                 }
// }

// // Login User : /api/user/login

// export const login = async(req,res)=>{
//     try{
//         const {email,password} = req.body;

//         if(!email || !password)
//             return res.json({success:false, message:'Email and password is required'});
//         const user = await User.findOne({email}) ;
//         if(!user){
//             return res.json({success:false,message:'Invalid Email or Password'});
//         }     
//         const isMatch= await bcrypt.compare(password,user.password)
 
//         if(!isMatch)
//             return res.json({success:false,message:'Invalid email or password'});

//          const token= jwt.sign({ id:user._id},process.env.JWT_SECRET,{expiresIn:'7D'});
//             res.cookie('token',token,
//                 {httpOnly:true, // Prevent javascript to prevent cookie
//                 secure: process.env.NODE_ENV === 'production',// Use secure cookie in production
//                 sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict', // CSRF protection
//                 maxAge: 7 * 24 * 60 * 60 * 100, // Cookie expiration time
//             })
//             return res.json({success:true,user:{_id: user._id,email:user.email, name:user.name}})

//       }  catch(error){
//         console.log(error.message);
//         res.json({success:false,message:error.message});
//       }
// }

// // Check Auth : /api/user/is-auth

// export const isAuth = async (req,res)=>{
//     try{
//         // const {userId} = req.body;
//         // const user = await User.findById(userId).select("-password")
//         // return res.json({success:true,user})
//         const user = await User.findById(req.userId).select("-password");
//         if (!user) return res.json({ success: false, message: "User not found" });
//         return res.json({ success: true, user });

//     }catch(error){
//         console.log("isAuth",error.message);  
//         res.json({success:false,message:error.message});
//     }
// }

// //Logout User : /api/user/logout

// export const logout = async(req,res)=>{
//     try{
//         res.clearCookie('token',{
//             httpOnly:true,
//             secure:process.env.NODE_ENV === 'production',
//             sameSite:process.env.NODE_ENV === 'production' ? 'none' : 'strict',

//         });
//         return res.json({success:true,message:"Logged Out"})
//     } catch(error){
//         console.log(error.message);
//         res.json({success: false, message: error.message});

//     }
// }


// Register User: /api/user/register

import User from "../models/User.js";
import bcrypt from 'bcryptjs';
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

// ⚠️ IMPORTANT: Update this path to wherever your redisClient is actually exported from!
import  redisClient  from "../configs/redisClient.js"; 

// --- RATE LIMITERS ---

// 1. Register Limiter: Stricter limits to prevent spam account creation
export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour window
    max: 5, // Limit each IP to 5 account creations per hour
    message: { success: false, message: "Too many accounts created from this IP. Please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
        prefix: "rate_limit_register:",
    }),
});

// 2. Login Limiter: Prevents brute-force password guessing
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes window
    max: 5, // Limit each IP to 5 login attempts per 15 minutes
    message: { success: false, message: "Too many login attempts. Please try again in 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (...args) => redisClient.sendCommand(args),
        prefix: "rate_limit_login:",
    }),
});

// --- CONTROLLERS ---

export const register = async (req, res) => {
    try { 
        const {name, email, password} = req.body;

        if(!name || !email || !password){
            return res.json({success: false, message: "Missing Details"});
        }

        const existingUser = await User.findOne({email});

        if(existingUser)
            return res.json({success: false, message: 'User already exists'});

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({name, email, password: hashedPassword});

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        
        res.cookie('token', token, {
            httpOnly: true, // Prevent javascript to access cookie
            secure: process.env.NODE_ENV === 'production', // Use secure cookie in production
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict', // CSRF protection
            maxAge: 7 * 24 * 60 * 60 * 1000, // Fixed: multiplied by 1000 for milliseconds (7 Days)
        });
        
        return res.json({success: true, user: {_id: user._id, email: user.email, name: user.name}});
     } 
    catch(error){
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

// Login User : /api/user/login
export const login = async (req, res) => {
    try {
        const {email, password} = req.body;

        if(!email || !password)
            return res.json({success: false, message: 'Email and password is required'});
            
        const user = await User.findOne({email});
        
        if(!user){
            return res.json({success: false, message: 'Invalid Email or Password'});
        }    
        
        const isMatch = await bcrypt.compare(password, user.password);
 
        if(!isMatch)
            return res.json({success: false, message: 'Invalid email or password'});

         const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
         
         res.cookie('token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000, // Fixed: multiplied by 1000
            });
            
            return res.json({success: true, user: {_id: user._id, email: user.email, name: user.name}});

      } catch(error){
        console.log(error.message);
        res.json({success: false, message: error.message});
      }
}

// Check Auth : /api/user/is-auth
export const isAuth = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("-password");
        if (!user) return res.json({ success: false, message: "User not found" });
        return res.json({ success: true, user });

    } catch(error){
        console.log("isAuth", error.message);  
        res.json({success: false, message: error.message});
    }
}

//Logout User : /api/user/logout
export const logout = async (req, res) => {
    try {
        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
        });
        return res.json({success: true, message: "Logged Out"});
    } catch(error){
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}