import requests
import os
from datetime import datetime

# ================= CONFIGURAÇÕES =================
CHANNEL_ID = os.environ.get("DISCORD_CHANNEL_ID", "")
USER_TOKEN = os.environ.get("DISCORD_USER_TOKEN", "")
SAVE_FOLDER = os.path.join(os.environ['USERPROFILE'], 'Desktop', "Discord_Clouds")

if not os.path.exists(SAVE_FOLDER):
    os.makedirs(SAVE_FOLDER)

def get_last_cloud_today():
    today_str = datetime.now().strftime("%Y-%m-%d")
    headers = {"Authorization": USER_TOKEN}
    url = f"https://discord.com/api/v9/channels/{CHANNEL_ID}/messages?limit=50"
    
    try:
        res = requests.get(url, headers=headers)
        if res.status_code != 200:
            print(f"ERROR_STATUS:{res.status_code}")
            return

        messages = res.json()
        for msg in messages:
            # Verifica se foi postado hoje
            if not msg.get("timestamp", "").startswith(today_str):
                continue
                
            for att in msg.get("attachments", []):
                if att["filename"].endswith(".txt"):
                    file_name = att["filename"]
                    save_path = os.path.join(SAVE_FOLDER, file_name)
                    
                    # Baixa apenas este
                    file_data = requests.get(att["url"]).text
                    with open(save_path, "w", encoding="utf-8") as f:
                        f.write(file_data)
                    
                    print(f"LAST_FILE_PATH:{save_path}")
                    return
        
        print("NO_FILES_FOUND_TODAY")
    except Exception as e:
        print(f"ERROR:{e}")

if __name__ == "__main__":
    get_last_cloud_today()
