from flask import Flask, jsonify, Blueprint

app = Flask(__name__)

# API version 1
v1 = Blueprint('v1', __name__, url_prefix='/api/v1')

# API version 2
v2 = Blueprint('v2', __name__, url_prefix='/api/v2')


# Custom Error Class
class APIError(Exception):
    def __init__(self, message, status_code=400, error_code="BAD_REQUEST"):
        self.message = message
        self.status_code = status_code
        self.error_code = error_code


# Version 1 API
@v1.route('/users')
def users_v1():
    return jsonify({"message": "Users API Version 1"})


# Version 2 API
@v2.route('/users')
def users_v2():
    return jsonify({
        "message": "Users API Version 2",
        "version": "2"
    })


# Global Error Handler
@app.errorhandler(APIError)
def handle_api_error(error):
    response = {
        "success": False,
        "error": {
            "code": error.error_code,
            "message": error.message
        }
    }
    return jsonify(response), error.status_code


# Handle 404 errors
@app.errorhandler(404)
def handle_not_found(error):
    return jsonify({
        "success": False,
        "error": {
            "code": "NOT_FOUND",
            "message": "Requested resource not found"
        }
    }), 404


# Handle unexpected errors
@app.errorhandler(Exception)
def handle_general_error(error):
    app.logger.exception("Unexpected server error")
    return jsonify({
        "success": False,
        "error": {
            "code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected error occurred"
        }
    }), 500


# Register API versions
app.register_blueprint(v1)
app.register_blueprint(v2)


if __name__ == '__main__':
    app.run(debug=False)