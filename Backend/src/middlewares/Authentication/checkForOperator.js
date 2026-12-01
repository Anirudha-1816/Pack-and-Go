import Operator from "../../models/users/operatorsModel.js";
import statusCode from "../../utils/statusCodes.js";

const checkForOperator = async (req, res, next) => {
  try {
    if (req.user?.role !== "operator") {
      const error = new Error("Operator access required.");
      error.status = statusCode.FORBIDDEN;
      return next(error);
    }

    const operator = await Operator.findById(req.user.userId).select("status");
    if (!operator || operator.status !== "approved") {
      const error = new Error("An approved operator account is required.");
      error.status = statusCode.FORBIDDEN;
      return next(error);
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export default checkForOperator;
