class Normalize
{
    constructor(lastId, out) {
        this.lastId = lastId;
        this.out = document.getElementById(out);
        this.userList = [];
    }

    getUserList() {
        BX24.callMethod('user.get', {"SORT": "ID", "ORDER": "asc", ">ID": nm.lastId}, (res) => {
            if (res.error()) {
                nm.setMessage(`Ошибка запроса: ${res.error()}`, true);
                return false;
            }

            let total = res.data().length;
            nm.setMessage(`Получено записей: ${total}`);
            
            if (total > 0) {
                let counter = 0;
                for (let user of res.data()) {
                    if (user.NAME) {
                        let regTest = user.NAME.match(/[а-яА-ЯёЁ]+\s+[а-яА-ЯёЁ]+/);
                        if (regTest) {
                            let userName = user.NAME.split(/\s+/);
                            nm.userList.push({[`upd_user_${user.ID}`]: ["user.update", {"ID": user.ID, "NAME": userName[0], "SECOND_NAME": userName[1]}]});
                            counter ++;
                        }
                    }
                }
                nm.setMessage(`  из них не нормализованы: ${counter}`);
            }

            if (res.more()) {
                res.next();
            } else {
                nm.updateUsers();
            }
        });
    }

    updateUsers() {
        let total_cmd = nm.userList.length;
        if (total_cmd > 0) {
            nm.setMessage(`Всего выбрано записей для нормализации: ${total_cmd}`);
            let beg = 0, end = 50, cmd_batch = nm.userList.slice(beg, end);

            while (cmd_batch.length > 0) {
                let cmd = {};
                for (let item of cmd_batch) {
                    for (let key in item) {
                        cmd[key] = item[key];
                    }
                }
                
                BX24.callBatch(cmd, (res) => {
                    console.log(res);
                    for (let key in cmd) {
                        if (res[key].error()) {
                            nm.setMessage(`Ошибка нормализации. Не удалось обновить запись с ID=${cmd[key][1].ID}`, true);
                        }
                    }
                });

                beg += 50;
                end += 50;
                cmd_batch = nm.userList.slice(beg, end);
            }
        }
    }

    setMessage(message, error=false) {
        let msgColor = !error ? "#006400" : "#ff0000";
        let msg = `<p style="color:${msgColor};">${message}</p>`;
        nm.out.innerHTML += msg;
    }
} 

function clickRunButton() {
    nm.setMessage("Старт проверки");
    BX24.init(nm.getUserList);
}

let nm = new Normalize(0, "progress");

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('start').addEventListener('click', clickRunButton);
})