import requests
import re
import os

# ================= CONFIGURAÇÕES =================
CHANNEL_ID = os.environ.get("DISCORD_CHANNEL_ID", "")
USER_TOKEN = os.environ.get("DISCORD_USER_TOKEN", "")
# Salva na Área de Trabalho
DESKTOP_PATH = os.path.join(os.environ['USERPROFILE'], 'Desktop')
SAVE_FOLDER = os.path.join(DESKTOP_PATH, "Discord_Clouds")

if not os.path.exists(SAVE_FOLDER):
    os.makedirs(SAVE_FOLDER)

def extract_creds(text):
    pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}:[^\s]+'
    return re.findall(pattern, text)

def get_clouds():
    print(f"[*] Buscando Clouds no canal {CHANNEL_ID}...")
    headers = {"Authorization": USER_TOKEN}
    url = f"https://discord.com/api/v9/channels/{CHANNEL_ID}/messages?limit=50"
    
    try:
        res = requests.get(url, headers=headers)
        if res.status_code != 200:
            print(f"[!] Erro: {res.status_code}")
            return

        messages = res.json()
        total_files = 0
        
        for msg in messages:
            for att in msg.get("attachments", []):
                if att["filename"].endswith(".txt"):
                    file_name = att["filename"]
                    save_path = os.path.join(SAVE_FOLDER, file_name)
                    
                    if not os.path.exists(save_path):
                        print(f"[*] Baixando: {file_name}")
                        file_data = requests.get(att["url"]).text
                        with open(save_path, "w", encoding="utf-8") as f:
                            f.write(file_data)
                        
                        creds = extract_creds(file_data)
                        with open(os.path.join(SAVE_FOLDER, "all_combos.txt"), "a", encoding="utf-8") as f:
                            for c in creds: f.write(c + "\n")
                        total_files += 1
        
        print(f"[DONE] {total_files} novos arquivos em: {SAVE_FOLDER}")
    except Exception as e: print(f"[!] Erro: {e}")

if __name__ == "__main__":
    get_clouds()
