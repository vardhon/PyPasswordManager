from tkinter import *
from tkinter import messagebox
import requests
from api_client import api


class AuthManager:

    def __init__(self):
        self.remaining_attempts = 3
        self.window = None
        self.password_entry = None
        self.enter_pass_entry = None
        self.re_pass_entry = None
        self.authenticated = False
        self.enter_email_entry = None
        self.user_email = None

    def clear_window(self):
        for widget in self.window.winfo_children():
            widget.destroy()

    def switch_login(self):
        self.create_login_window()

    def switch_signup(self):
        self.create_signup_window()

    def login(self, event=None):
        if self.remaining_attempts != 0:
            email = self.enter_email_entry.get().strip()
            password = self.password_entry.get().strip()
            if password and email:
                try:
                    result = api.login(email, password)
                except requests.exceptions.HTTPError as err:
                    if err.response is not None and err.response.status_code == 403:
                        self.remaining_attempts -= 1
                        messagebox.showerror("Error", f"Invalid credentials!\nRemaining chances: {self.remaining_attempts}")
                        self.enter_email_entry.delete(0, END)
                        self.password_entry.delete(0, END)
                        self.enter_email_entry.focus()
                        if self.remaining_attempts == 0:
                            self.window.destroy()
                    else:
                        messagebox.showerror("Error", f"An error occurred: {err}")
                else:
                    self.window.destroy()
                    self.authenticated = password
                    self.user_email = email

            else:
                messagebox.showinfo(message="Enter the details!")
                self.enter_email_entry.focus_set()

    def signup(self, event=None):
        email = self.enter_email_entry.get().strip()
        p1 = self.enter_pass_entry.get().strip()
        p2 = self.re_pass_entry.get().strip()
        if not email or not p1 or not p2:
            messagebox.showinfo(message="Enter the details!")
            self.enter_email_entry.focus_set()
            return
        if p1 == p2:
            if len(p1) >= 8:
                try:
                    result = api.signup(email, p1)
                except requests.exceptions.HTTPError as err:
                    if err.response is not None and err.response.status_code == 409:
                        messagebox.showerror("Error", "This email is already registered.")
                        self.enter_email_entry.delete(0, END)
                        self.enter_pass_entry.delete(0, END)
                        self.re_pass_entry.delete(0, END)
                        self.enter_email_entry.focus()
                    else:
                        messagebox.showerror("Error", f"An error occurred: {err}")
                else:
                    self.window.destroy()
                    self.authenticated = p1
                    self.user_email = email
 

            else:
                messagebox.showinfo(message="Minimum 8 characters required!")
        else:
            messagebox.showinfo(message="Passwords do not match!")

    def create_login_window(self):

        if self.window is None:
            self.window = Tk()
        else:
            self.clear_window()
        self.window.title("Login")
        self.window.config(padx=50, pady=40, bg="#F4F6F8")

        # ---------------- TITLE ---------------- #

        title_label = Label(
            self.window,
            text="Welcome Back",
            font=("Arial", 20, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )
        title_label.grid(
            column=1,
            row=0,
            columnspan=2,
            pady=(0, 30)
        )

        # ---------------- EMAIL ---------------- #

        enter_email_label = Label(
            self.window,
            text="Email",
            font=("Arial", 11, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )
        enter_email_label.grid(
            column=1,
            row=1,
            sticky="e",
            padx=(0, 10),
            pady=8
        )

        self.enter_email_entry = Entry(
            self.window,
            width=30,
            font=("Arial", 11),
            bd=1,
            relief="solid"
        )
        self.enter_email_entry.grid(
            column=2,
            row=1,
            ipady=5
        )

        self.enter_email_entry.focus()

        self.enter_email_entry.bind(
            "<Return>",
            lambda event: self.password_entry.focus()
        )

        # ---------------- PASSWORD ---------------- #

        password_label = Label(
            self.window,
            text="Password",
            font=("Arial", 11, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )
        password_label.grid(
            column=1,
            row=2,
            sticky="e",
            padx=(0, 10),
            pady=8
        )

        self.password_entry = Entry(
            self.window,
            width=30,
            show="*",
            font=("Arial", 11),
            bd=1,
            relief="solid"
        )
        self.password_entry.grid(
            column=2,
            row=2,
            ipady=5
        )

        self.password_entry.bind(
            "<Return>",
            self.login
        )

        # ---------------- LOGIN BUTTON ---------------- #

        proceed_button = Button(
            self.window,
            text="Login",
            command=self.login,
            bg="#1976D2",
            fg="white",
            activebackground="#1565C0",
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 11, "bold"),
            padx=10,
            pady=8,
            width=30
        )

        proceed_button.grid(
            column=1,
            row=3,
            columnspan=2,
            pady=(25, 10)
        )

        # ---------------- SIGNUP BUTTON ---------------- #

        switch_button = Button(
            self.window,
            text="Create New Account",
            command=self.switch_signup,
            bg="#757575",
            fg="white",
            activebackground="#616161",
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 10, "bold"),
            padx=10,
            pady=7,
            width=30
        )

        switch_button.grid(
            column=1,
            row=4,
            columnspan=2,
            pady=(5, 0)
        )


    def create_signup_window(self):

        if self.window is None:
            self.window = Tk()
        else:
            self.clear_window()
        self.window.title("Create Master Password")
        self.window.config(padx=50, pady=40, bg="#F4F6F8")

        # ---------------- TITLE ---------------- #

        title_label = Label(
            self.window,
            text="Create Account",
            font=("Arial", 20, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )

        title_label.grid(
            column=1,
            row=0,
            columnspan=2,
            pady=(0, 30)
        )

        # ---------------- EMAIL ---------------- #

        enter_email_label = Label(
            self.window,
            text="Email",
            font=("Arial", 11, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )

        enter_email_label.grid(
            column=1,
            row=1,
            sticky="e",
            padx=(0, 10),
            pady=8
        )

        self.enter_email_entry = Entry(
            self.window,
            width=30,
            font=("Arial", 11),
            bd=1,
            relief="solid"
        )

        self.enter_email_entry.grid(
            column=2,
            row=1,
            ipady=5
        )

        self.enter_email_entry.focus()

        self.enter_email_entry.bind(
            "<Return>",
            lambda event: self.enter_pass_entry.focus()
        )

        # ---------------- PASSWORD ---------------- #

        enter_pass_label = Label(
            self.window,
            text="Password",
            font=("Arial", 11, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )

        enter_pass_label.grid(
            column=1,
            row=2,
            sticky="e",
            padx=(0, 10),
            pady=8
        )

        self.enter_pass_entry = Entry(
            self.window,
            width=30,
            show="*",
            font=("Arial", 11),
            bd=1,
            relief="solid"
        )

        self.enter_pass_entry.grid(
            column=2,
            row=2,
            ipady=5
        )

        self.enter_pass_entry.bind(
            "<Return>",
            lambda event: self.re_pass_entry.focus()
        )

        # ---------------- CONFIRM PASSWORD ---------------- #

        re_pass_label = Label(
            self.window,
            text="Confirm Password",
            font=("Arial", 11, "bold"),
            bg="#F4F6F8",
            fg="#263238"
        )

        re_pass_label.grid(
            column=1,
            row=3,
            sticky="e",
            padx=(0, 10),
            pady=8
        )

        self.re_pass_entry = Entry(
            self.window,
            width=30,
            show="*",
            font=("Arial", 11),
            bd=1,
            relief="solid"
        )

        self.re_pass_entry.grid(
            column=2,
            row=3,
            ipady=5
        )

        self.re_pass_entry.bind(
            "<Return>",
            self.signup
        )

        # ---------------- SIGNUP BUTTON ---------------- #

        proceed_button = Button(
            self.window,
            text="Create Account",
            command=self.signup,
            bg="#4CAF50",
            fg="white",
            activebackground="#43A047",
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 11, "bold"),
            padx=10,
            pady=8,
            width=30
        )

        proceed_button.grid(
            column=1,
            row=4,
            columnspan=2,
            pady=(25, 10)
        )

        # ---------------- LOGIN BUTTON ---------------- #

        switch_button = Button(
            self.window,
            text="Already have an account? Login",
            command=self.switch_login,
            bg="#757575",
            fg="white",
            activebackground="#616161",
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 10, "bold"),
            padx=10,
            pady=7,
            width=30
        )

        switch_button.grid(
            column=1,
            row=5,
            columnspan=2,
            pady=(5, 0)
        )



    def authenticate(self):
        self.create_login_window()
        self.window.mainloop()
        return self.authenticated, self.user_email
