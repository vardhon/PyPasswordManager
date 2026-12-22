from tkinter import *
from tkinter import messagebox
import generator, requests
from pathlib import Path
from api_client import api

BASE_DIR = Path(__file__).resolve().parent


class PasswordManager:
    def __init__(self, master_password, user_email):
        self.search_icon = None
        self.delete_icon = None
        self.save_icon = None
        self.generate_icon = None
        self.logo = None
        self.window = None
        self.website_entry = None
        self.email_entry = None
        self.password_entry = None
        self.title_entry = None
        self.user_email = user_email
        self.master_password = master_password
        self.editing_password_id = None

    # ------------------------- ADD PASSWORD ---------------------------- #
    def add_password(self):
        title = self.title_entry.get().strip()
        website = self.website_entry.get().strip()
        email = self.email_entry.get().strip()
        password = self.password_entry.get().strip()
        if len(website) == 0 or len(email) == 0 or len(password) == 0:
            messagebox.showerror(title="Oops", message="Please don't leave any fields empty!")
            self.title_entry.focus_set()
        else:
            try:
                if self.editing_password_id is None:
                    api.create_password(title, email, password, website, self.master_password)
                    message = f"Password with the title: {title} has been successfully saved"
                else:
                    api.update_password(self.editing_password_id, title, email, password, website, self.master_password)
                    self.editing_password_id = None
                    self.save_button.config(text="Save Password")
                    message = f"Password with the title: {title} has been successfully updated"
            except requests.exceptions.RequestException as err:
                messagebox.showerror("Error", f"An error occurred: {err}")
                return
            messagebox.showinfo(title="Success", message=message)
            self.title_entry.focus()
            self.title_entry.delete(0, END)
            self.website_entry.delete(0, END)
            self.password_entry.delete(0, END)


    # --------------------------- SEARCH PASSWORD ------------------------------ #
    def search_password(self):
        search_site1 = self.website_entry.get().strip()
        search_site2 = self.title_entry.get().strip()
        search_site = search_site1 if search_site1 else search_site2
        result_site = False
        if search_site:
            try:
                result_site = api.get_passwords(search_site)
            except requests.exceptions.HTTPError as err:
                if err.response is not None and err.response.status_code == 404:
                    messagebox.showerror("Error", "Password not found!.")
                else:
                    messagebox.showerror("Error", f"An error occurred: {err}")
            if result_site:
                result_str = ''
                for i in range(len(result_site)):
                    result = api.get_password(result_site[i]['id'], self.master_password)
                    id = result_site[i]['id']
                    title = result_site[i]["title"]
                    email = result_site[i]["email"]
                    website_url = result_site[i]["website_url"]
                    password = result["password"]
                    result_str += f"{i+1}: {title}\nid: {id}\nemail: {email}\nwebsite_url: {website_url}\npassword: {password}\n\n"
                if len(result_site) == 1:
                    self.window.clipboard_clear()
                    self.window.clipboard_append(password)
                    messagebox.showinfo(
                        title="Details",
                        message=result_str + "\nPassword copied to clipboard!"
                    )
                else:
                    messagebox.showinfo(title="Details", message=result_str)
            self.website_entry.delete(0, END)
            self.title_entry.delete(0, END)
            self.title_entry.focus()
            self.password_entry.delete(0, END)
        else:
            messagebox.showerror('Enter any keyword to search.')


    def clear_window(self):
        for widget in self.window.winfo_children():
            widget.destroy()
        for column in range(4):
            self.window.grid_columnconfigure(column, weight=0)

    def get_all_passwords(self):

        try:
            result_site = api.get_passwords()
            self.clear_window()
            self.editing_password_id = None
            self.window.title("All Passwords")
            self.window.config(padx=40, pady=30, bg="#F4F6F8")

            # ---------------- TITLE ---------------- #

            title_label = Label(
                self.window,
                text="Your Saved Passwords",
                font=("Arial", 20, "bold"),
                bg="#F4F6F8",
                fg="#263238"
            )

            title_label.grid(
                column=1,
                row=0,
                columnspan=3,
                pady=(0, 25)
            )

            # ---------------- PASSWORD LIST ---------------- #

            if result_site:

                for i in range(len(result_site)):

                    title = result_site[i]["title"]
                    email = result_site[i]["email"]
                    website_url = result_site[i]["website_url"]
                    password_id = result_site[i]["id"]

                    # Password information

                    details_label = Label(
                        self.window,
                        text=f"{i+1}. {title}\n"
                            f"Email: {email}\n"
                            f"Website: {website_url}",
                        font=("Arial", 11),
                        bg="#FFFFFF",
                        fg="#263238",
                        justify="left",
                        anchor="w",
                        width=35,
                        padx=15,
                        pady=12
                    )

                    details_label.grid(
                        column=1,
                        row=i + 1,
                        padx=(0, 5),
                        pady=5,
                        sticky="w"
                    )

                    # Delete button

                    delete_button = Button(
                        self.window,
                        text="Delete",
                        width=12,
                        command=lambda id=password_id: self.delete_password(id),
                        bg="#D32F2F",
                        fg="white",
                        activebackground="#C62828",
                        activeforeground="white",
                        relief="flat",
                        cursor="hand2",
                        font=("Arial", 10, "bold"),
                        padx=5,
                        pady=8
                    )

                    delete_button.grid(
                        column=2,
                        row=i + 1,
                        padx=5,
                        pady=5
                    )

                    # Update button

                    update_button = Button(
                        self.window,
                        text="Update",
                        width=12,
                        command=lambda result=result_site[i]: self.update_password(result),
                        bg="#1976D2",
                        fg="white",
                        activebackground="#1565C0",
                        activeforeground="white",
                        relief="flat",
                        cursor="hand2",
                        font=("Arial", 10, "bold"),
                        padx=5,
                        pady=8
                    )

                    update_button.grid(
                        column=3,
                        row=i + 1,
                        padx=(5, 0),
                        pady=5
                    )

            else:

                no_passwords_label = Label(
                    self.window,
                    text="No passwords found.",
                    font=("Arial", 14),
                    bg="#F4F6F8",
                    fg="#263238"
                )

                no_passwords_label.grid(
                    column=1,
                    row=1,
                    columnspan=3,
                    padx=40,
                    pady=40
                )
            back_button = Button(
                self.window,
                text="Back",
                command=lambda: self.setup_ui(mainloop=False),
                bg="#757575",
                fg="white",
                relief="flat",
                cursor="hand2",
                font=("Arial", 11, "bold"),
                padx=15,
                pady=8
            )

            back_button.grid(
                column=1,
                row=len(result_site) + 2,
                columnspan=3,
                pady=(20, 0)
            )
        except requests.exceptions.RequestException as err:

            messagebox.showerror(
                "Error",
                f"An error occurred: {err}"
            )

    def update_password(self, result):
        try:
            password = api.get_password(result['id'], self.master_password)['password']
        except requests.exceptions.RequestException as err:
            messagebox.showerror("Error", f"An error occurred: {err}")
            return

        self.editing_password_id = result['id']
        self.setup_ui(mainloop=False)
        self.title_entry.insert(0, result['title'])
        self.password_entry.insert(0, password)
        self.website_entry.insert(0, result['website_url'])
        self.email_entry.delete(0, END)
        self.email_entry.insert(0, result['email'])

    def delete_password(self, id):
        api.delete_password(id)
        self.get_all_passwords()

    def toggle_password(self):
        if self.password_entry.cget("show") == "*":
            self.password_entry.config(show="")
            self.show_button.config(image=self.eye_off_icon)
        else:
            self.password_entry.config(show="*")
            self.show_button.config(image=self.eye_icon)

    def generate_password(self):
        self.password_entry.delete(0, END)
        self.password_entry.insert(0, generator.generate_password())

    def setup_ui(self, mainloop=True):
        if self.window is None:
            self.window = Tk()
        else:
            self.clear_window()
        self.window.title("PyPasswordManager")
        self.window.config(padx=50, pady=35, bg="#F4F6F8")

        # ---------------- COLORS ---------------- #

        BG = "#F4F6F8"

        PRIMARY = "#1976D2"
        PRIMARY_ACTIVE = "#1565C0"

        SUCCESS = "#43A047"
        SUCCESS_ACTIVE = "#388E3C"

        DANGER = "#D32F2F"
        DANGER_ACTIVE = "#B71C1C"

        SECONDARY = "#757575"
        SECONDARY_ACTIVE = "#616161"

        TEXT = "#263238"

        # ---------------- GRID CONFIG ---------------- #

        self.window.grid_columnconfigure(0, weight=0)
        self.window.grid_columnconfigure(1, weight=1)
        self.window.grid_columnconfigure(2, weight=0)
        self.window.grid_columnconfigure(3, weight=0)

        # ---------------- ICONS ---------------- #

        self.delete_icon = PhotoImage(
            file=BASE_DIR / "assets" / "delete_icon.png"
        )

        self.logo = PhotoImage(
            file=BASE_DIR / "assets" / "logo.png"
        )

        self.save_icon = PhotoImage(
            file=BASE_DIR / "assets" / "save_icon.png"
        )

        self.search_icon = PhotoImage(
            file=BASE_DIR / "assets" / "search_icon.png"
        )

        self.generate_icon = PhotoImage(
            file=BASE_DIR / "assets" / "generate_icon.png"
        )

        # ---------------- LOGO ---------------- #

        canvas = Canvas(
            self.window,
            width=200,
            height=220,
            bg=BG,
            highlightthickness=0
        )

        canvas.create_image(
            100,
            105,
            image=self.logo
        )

        canvas.grid(
            column=0,
            row=0,
            columnspan=4,
            pady=(0, 25)
        )

        # ---------------- LABELS ---------------- #

        title_label = Label(
            self.window,
            text="Title:",
            font=("Arial", 16),
            bg=BG,
            fg=TEXT
        )

        title_label.grid(
            column=0,
            row=1,
            sticky="e",
            padx=(0, 15),
            pady=10
        )


        website_label = Label(
            self.window,
            text="Website:",
            font=("Arial", 16),
            bg=BG,
            fg=TEXT
        )

        website_label.grid(
            column=0,
            row=2,
            sticky="e",
            padx=(0, 15),
            pady=10
        )


        email_label = Label(
            self.window,
            text="Email/Username:",
            font=("Arial", 16),
            bg=BG,
            fg=TEXT
        )

        email_label.grid(
            column=0,
            row=3,
            sticky="e",
            padx=(0, 15),
            pady=10
        )


        password_label = Label(
            self.window,
            text="Password:",
            font=("Arial", 16),
            bg=BG,
            fg=TEXT
        )

        password_label.grid(
            column=0,
            row=4,
            sticky="e",
            padx=(0, 15),
            pady=10
        )

        # ---------------- ENTRIES ---------------- #

        self.title_entry = Entry(
            self.window,
            font=("Arial", 14),
            bd=1,
            relief="solid"
        )

        self.title_entry.grid(
            column=1,
            row=1,
            columnspan=3,
            sticky="ew",
            ipady=7,
            pady=10
        )



        self.website_entry = Entry(
            self.window,
            font=("Arial", 14),
            bd=1,
            relief="solid"
        )

        self.website_entry.grid(
            column=1,
            row=2,
            sticky="ew",
            ipady=7,
            pady=10
        )


        self.email_entry = Entry(
            self.window,
            font=("Arial", 14),
            bd=1,
            relief="solid"
        )

        self.email_entry.insert(
            0,
            self.user_email
        )

        self.email_entry.grid(
            column=1,
            row=3,
            columnspan=3,
            sticky="ew",
            ipady=7,
            pady=10
        )


        self.eye_icon = PhotoImage(file=BASE_DIR / "assets" / "eye.png")
        self.eye_off_icon = PhotoImage(file=BASE_DIR / "assets" / "eye_off.png")

        password_frame = Frame(self.window, bg="white", bd=1, relief="solid")
        password_frame.grid(
            column=1,
            row=4,
            columnspan=2,
            sticky="ew",
            pady=10
        )
        password_frame.grid_columnconfigure(0, weight=1)

        self.password_entry = Entry(
            password_frame,
            show="*",
            font=("Arial", 14),
            bg="white",
            bd=0,
            highlightthickness=0
        )
        self.password_entry.grid(row=0, column=0, sticky="ew", ipady=7, padx=(3, 0))

        self.show_button = Button(
            password_frame,
            image=self.eye_icon,
            command=self.toggle_password,
            bd=0,
            highlightthickness=0,
            bg="white",
            activebackground="white",
            cursor="hand2"
        )
        self.show_button.grid(row=0, column=1, padx=5)

        # ---------------- BUTTONS ---------------- #

        search_button = Button(
            self.window,
            text="Search",
            image=self.search_icon,
            compound="left",
            command=self.search_password,
            bg=PRIMARY,
            fg="white",
            activebackground=PRIMARY_ACTIVE,
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 13, "bold"),
            padx=15,
            pady=8
        )

        search_button.grid(
            column=2,
            row=2,
            padx=(15, 8),
            pady=10
        )


        delete_button = Button(
            self.window,
            text="List all",
            image=self.delete_icon,
            compound="left",
            command=self.get_all_passwords,
            bg=DANGER,
            fg="white",
            activebackground=DANGER_ACTIVE,
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 13, "bold"),
            padx=15,
            pady=8
        )

        delete_button.grid(
            column=3,
            row=2,
            padx=(8, 0),
            pady=10
        )


        generate_button = Button(
            self.window,
            text="Generate",
            image=self.generate_icon,
            compound="left",
            command=self.generate_password,
            bg=SECONDARY,
            fg="white",
            activebackground=SECONDARY_ACTIVE,
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 13, "bold"),
            padx=15,
            pady=8
        )

        generate_button.grid(
            column=3,
            row=4,
            padx=(15, 0),
            pady=10
        )


        self.save_button = Button(
            self.window,
            text="Save Password" if self.editing_password_id is None else "Update Password",
            image=self.save_icon,
            compound="left",
            command=self.add_password,
            bg=SUCCESS,
            fg="white",
            activebackground=SUCCESS_ACTIVE,
            activeforeground="white",
            relief="flat",
            cursor="hand2",
            font=("Arial", 14, "bold"),
            padx=25,
            pady=10
        )

        self.save_button.grid(
            column=1,
            row=5,
            columnspan=3,
            sticky="ew",
            pady=(35, 10)
        )
        self.title_entry.bind(
            "<Return>",
            lambda event: self.website_entry.focus_set()
        )

        self.website_entry.bind(
            "<Return>",
            lambda event: self.email_entry.focus_set()
        )

        self.email_entry.bind(
            "<Return>",
            lambda event: self.password_entry.focus_set()
        )

        self.password_entry.bind(
            "<Return>",
            lambda event: self.add_password()
        )
        self.window.after_idle(self.title_entry.focus_set)

        if mainloop:
            self.window.mainloop()
