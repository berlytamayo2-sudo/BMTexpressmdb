const errorHandler = (err, req, res, next) => {
    console.error(err);

    // INVALID JSON PAYLOAD
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid JSON format"
        });
    }

    // INVALID MONGODB ID
    if (err.name === "CastError") {
        return res.status(400).json({
            message: "Invalid resource ID"
        });
    }

    // MONGOOSE VALIDATION ERROR
    if (err.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            error: err.message
        });
    }

    // DUPLICATE KEY ERROR
    if (err.code === 11000) {
        return res.status(409).json({
            message: "Duplicate value is not allowed"
        });
    }

    // DEFAULT SERVER ERROR
    res.status(500).json({
        message: "Internal server error"
    });
};

module.exports = errorHandler;
