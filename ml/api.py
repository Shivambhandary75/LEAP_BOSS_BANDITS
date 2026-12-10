import joblib
import pandas as pd
from fastapi import FastAPI
m = joblib.load("model.joblib")
app=FastAPI()
NAMES=["healthy","subclinical","clinical"]
LABELS={"milk_ec_ms_cm": "Milk EC","ec_quater_ratio":"EC rise vs own baseline","milk_clots_flakes":"Clots in milk","thi":"Heat index"}

@app.post("/predict")
def predict(data: dict):
    row=m["healthy"].copy()
    for col, value in data.items():
        try:
            if col in row:
                row[col]= float(value)
        except (ValueError,TypeError):
            pass
    t, h = row["ambient_temp_c"], row["humidity_pct"]
    row["thi"]=(1.8*t+32)-(0.55-0.0055*h)* (1.8*t-26)
    X=pd.DataFrame([row])[m["cols"]]
    p=m["model"].predict_proba(X)[0]
    risk=1-p[0]
    label=NAMES[1+p[1:].argmax()]if risk > 0.35 else "healthy"

    z=((row-m["healthy"])/m["std"]).abs().sort_values(ascending=False)
    reasons= [f"{LABELS.get(c,c.replace('_',' '))} is {'high' if row[c]> m['healthy'][c]else' low'}({rows[c]:.1f})"
        for c in z.index[:3] if z[c]>0.5
    ]

    q= m["cond"].predict_proba(X)[0]
    others = [{"name": n.replace("_other","").replace("_"," "),"probabiltiy":round(float(v),2)}
    for n , v in sorted(zip(m["cond"].classes_,q),key=lambda t: -t[1])if n!="none"and v>0.15]
    return {"label":label , "probabiltiy":round (float(risk),3),"topReasons":reasons,"others": others}