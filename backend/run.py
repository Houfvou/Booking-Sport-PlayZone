from app import create_app

app = create_app()

if __name__ == '__main__':
    # Chạy server ở port 5000, bật chế độ debug để tự reload khi sửa code
    app.run(host='0.0.0.0', port=5000, debug=True)