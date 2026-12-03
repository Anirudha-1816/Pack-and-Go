import axios from  'axios'
import { apiBaseUrl } from "../config/apiBaseUrl";

const apiUsers = axios.create({
    baseURL : `${apiBaseUrl}/users`,
    withCredentials : true
}) 

export default apiUsers;     