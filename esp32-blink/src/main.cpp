#include <Arduino.h>
#include <OneWire.h>
#define DRIVE 25
#define COMMON 26
#define SENSE 34
#define LED 27

OneWire wire(4);
DallasTemperature temp(&wire);

const float RREF =1000;
float touchR = 80;
float milkEC=3.0;
float vLow=0;
float vHigh = 3300;

void blink(int times , int ms){
    for(int i =0;i<times ;i++){
        digitalWrite(LED,HIGH);
        delay(ms);
        digitalWrite(LED,LOW);
        delay(ms);

    }
}

void selfTest(){
    temp.requestTemperatures();
    bool tempOk= temp.getTempCByIndex(0)>-50;
    digitalWrite(DRIVE,HIGH);
    digitalWrite(COMMON,HIGH);
    delay(5);
    vHigh = analogReadMilliVolts(SENSE);
    digitalWrite(DRIVE ,LOW);
    digitalWrite(COMMON,LOW);
    delay(5);
    vLow = analogReadMilliVolts(SENSE);
    serial.printf("ADC low =%.0f high =%0f\n",vLow,vHigh);
    bool highOk =vHigh> 2500;
    bool lowOk = vLow <400;
    if(!tempOk)Serial.println("Problem with temperature");
    if(!highOk||!lowOk)Serial.println("problem cup circutoi");
    if(tempOk && highOk && lowOk){
        serial.println("Self test 0k");
        blink(2,400);
    }else{
        blink(5,100);
    }

}

float readR(){
    float v1=0,v2=0;
    for(int i =0 ;i<50;i++){
        digitalWrite(DRIVE,HIGH);
        digitalWrite(COMMON,LOW);
        delayMicroseconds(300);
        v1+=analogReadMilliVolts(SENSE);
        digitalWrite(DRIVE,LOW);
        digitalWrite(COMMON,HIGH);
        delayMicroseconds(300);
        v2+=analogReadMilliVolts(SENSE);
    }
    digitalWrite(COMM,LOW);
    v1=(v1/50-vLow)* 3300/(vHigh-vLow);
    v2=(v2/50-vLow)*3300/(vHigh-vLow);
    v1=constrain(v1,1,3299);
    v2=constrain(v2,1,3299);
    if(v2<60)return -1;
    float r1 = RREF* v1 /(3300-v1);
    float r2 = RREF* (3300-v2)/v2;
    return (r1+r2)/2;

}

void setup(){
    serial.begin(115200);
    pinMode(DRIVE,OUTPUT);
    pinMode(COMMON,OUTPUT);
    pinMode(LED,OUTPUT);
    temp.begin();
    delay(1000);
    selfTest();
}

void loop(){
    temp.requestTemperatures();
    float t = temp.getTempCByIndex(0);
    if(t<-50){
        Serial.println("Temperature probe not found - using 25C");
        t=25;
    }
    float r = readR();
    float ec = 1000/r /(1+0.02*(t-25));
    if(Serial.available()){
        char c = Serial.read();
        if((c=='T' || c=='t')&& r>=0) touchR=r;
        if((c=='M' || c=='m')&& r>0)milkEC =ec;

    }

    const char *state;
    if(r<0)state ="NO MILK nothing ";
    else if(r<=touchR * 1.5+20) state = "touch";
    else if (ec<milkEC *0.5)state = "NOT MILK";
    else if(ec>milkEC *1.2)state ="SALT MILK";
    else state ="MILK(Normal)";
    bool touch =(r>=0) && (r<=touchR* 1.5+20);
    bool salty= (r>touchR *1.5 +20) && (ec>milkEC*1.2);
    digitalWrite(LED,(touch || salty)HIGH:LOW);
    serial.printf("R=0f T=%1.f %s\n",r,t,state);
    delay(1000);
}