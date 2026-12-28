import requests


class APIClient:

    def __init__(self, base_url="https://pypasswordmanager.onrender.com"):
        self.base_url = base_url
        self.token = None

    def _headers(self):
        return {
            "Authorization": f"Bearer {self.token}"
        }

    def signup(self, email, password):
        response = requests.post(
            f"{self.base_url}/users/signup",
            json={
                "email": email,
                "password": password
            }
        )

        response.raise_for_status()

        data = response.json()
        self.token = data["access_token"]

        return data

    def login(self, email, password):
        response = requests.post(
            f"{self.base_url}/users/login",
            data={
                "username": email,
                "password": password
            }
        )

        response.raise_for_status()

        data = response.json()
        self.token = data["access_token"]

        return data

    def get_passwords(self, search=""):
        response = requests.get(
            f"{self.base_url}/passwords/",
            headers=self._headers(),
            params={"search": search}
        )

        response.raise_for_status()
        return response.json()

    def get_password(self, password_id, master_password):
        response = requests.get(
            f"{self.base_url}/passwords/{password_id}",
            headers=self._headers(),
            json={
                "master_password": master_password
            }
        )

        response.raise_for_status()
        return response.json()

    def create_password(self, title, email, password, website_url, master_password):
        response = requests.post(
            f"{self.base_url}/passwords/",
            headers=self._headers(),
            json={
                "title": title,
                "email": email,
                "password": password,
                "website_url": website_url,
                "master_password": master_password
            }
        )

        response.raise_for_status()
        return response.json()

    def update_password(self, password_id, title, email, password, website_url, master_password):
        response = requests.put(
            f"{self.base_url}/passwords/{password_id}",
            headers=self._headers(),
            json={
                "title": title,
                "email": email,
                "password": password,
                "website_url": website_url,
                "master_password": master_password
            }
        )

        response.raise_for_status()
        return response.json()

    def delete_password(self, password_id):
        response = requests.delete(
            f"{self.base_url}/passwords/{password_id}",
            headers=self._headers()
        )

        response.raise_for_status()

api = APIClient()