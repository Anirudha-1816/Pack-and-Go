import axios from "axios";
import { apiBaseUrl } from "../config/apiBaseUrl";

const adminApi = axios.create({
    baseURL : `${apiBaseUrl}/admin`,
    withCredentials:true
}) 

export default adminApi


