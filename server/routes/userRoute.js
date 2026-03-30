// import express from 'express';
// import { isAuth, login, logout, register } from '../controllers/userController.js';
// import authUser from '../middlewares/authUser.js';

// const userRouter= express.Router();

// userRouter.post('/register',register)
// userRouter.post('/login',login)
// userRouter.get('/is-auth',authUser,isAuth)
// userRouter.post('/logout',authUser,logout)

// export default userRouter;

import express from 'express';
// 1️⃣ Import the limiters you created in the controller
import { 
    isAuth, 
    login, 
    logout, 
    register, 
    registerLimiter, 
    loginLimiter 
} from '../controllers/userController.js';
import authUser from '../middlewares/authUser.js';

const userRouter = express.Router();

// 2️⃣ Add the limiters to your routes BEFORE the controller logic
userRouter.post('/register', registerLimiter, register);
userRouter.post('/login', loginLimiter, login);

// These routes don't need strict rate limiting, so they stay the same
userRouter.get('/is-auth', authUser, isAuth);
userRouter.post('/logout', authUser, logout);

export default userRouter;