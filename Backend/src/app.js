import configDotenv  from 'dotenv'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'




import userRouter from './routes/usersRoute.js'
import componentRouter from './routes/components/componentsRoutes.js'
import feedbackRouter from './routes/components/feedbackRoutes.js'
import verificationRoutes from './routes/verifications/otpVerificationRoutes.js'
import contactRouter from './routes/contactRoutes.js'
import bookingRouter from './routes/components/bookings/bookingsRoutes.js'
import tripRouter from './routes/trips/trips.js'
import adminRouter from './routes/admin/adminRoutes.js'
import paymentRouter from './routes/payments/paymentRoutes.js'
import operatorsRouter from './routes/operatorsRoutes.js'
import operatorTripRouter from './routes/operators/operatorTripRoutes.js'
import adminOperatorTripRouter from './routes/admin/adminOperatorTripRoutes.js'
import adminSettingsRouter from './routes/admin/adminSettingsRoutes.js'


import errorMiddleWare from './middlewares/errorHandlerMiddleware.js'
import connectToDataBase from './configs/dataBaseConnection.js'

import swaggerUi from 'swagger-ui-express'
import openApiSpec from './docs/openapi.js'

import {
  handleStripeWebhook,
} from './controllers/payments/paymentController.js'


const app = express()
configDotenv.config()
connectToDataBase()

const allowedOrigins = [
  "https://pack-and-k839aye2k-singhanirudha1816-2385s-projects.vercel.app",
  'https://pack-and-rde2ta65j-singhanirudha1816-2385s-projects.vercel.app',
  'https://pack-and-go-operators.vercel.app',
  'https://pack-and-go-operators.vercel.app',
  "https://pack-and-go-eight.vercel.app",
  'https://pack-and-go-admin.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:5174',
  'http://localhost:4174',
  'http://localhost:4175',
  'http://localhost:5175',
  'http://localhost:5176'
];

const configuredOrigins = (process.env.CLIENT_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

configuredOrigins.forEach((origin) => {
  if (!allowedOrigins.includes(origin)) allowedOrigins.push(origin);
});


app.set("trust proxy", 1);
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(cookieParser())
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec))

// Stripe needs the unparsed request bytes to check its webhook signature.
app.post(
  '/api/payments/stripe/webhook',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook
)

app.use(express.json())


app.use('/users',userRouter)
app.use('/components',componentRouter)
app.use('/feedback',feedbackRouter)
app.use('/contacts',contactRouter)
app.use('/otp',verificationRoutes)
app.use('/trip',tripRouter)
app.use('/booking',bookingRouter)
app.use('/admin',adminRouter)
app.use('/admin/operator-trips', adminOperatorTripRouter)
app.use('/api/payments',paymentRouter)
// Mount the more specific operator trip routes before the general operator API.
app.use('/operator/trips', operatorTripRouter)
app.use('/operator',operatorsRouter)
app.use('/admin', adminSettingsRouter)



app.use(errorMiddleWare)

export default app
