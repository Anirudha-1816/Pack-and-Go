import axios from "axios";
import { apiBaseUrl } from "../config/apiBaseUrl";

const baseApi = axios.create({
    baseURL : apiBaseUrl,
    withCredentials:true
}) 

export default baseApi