from auth import AuthManager
from ui import PasswordManager



def main():
    auth = AuthManager()
    master_password, user_email = auth.authenticate()
    if master_password[0]:
        app = PasswordManager(master_password, user_email)
        app.setup_ui()


if __name__ == "__main__":
    main()
