/* The rig, part 8: what every part is called and what it does, in one line. Tapping a part shows this.
   Machines add their own: Object.assign(Rig.PARTS,{valve:['Name','What it does.']}) */
(function(){
'use strict';
const R=window.Rig=window.Rig||{};R.PARTS=Object.assign(R.PARTS||{},{
 compressor:['Compressor','Takes in cool, low-pressure vapor and pushes it out hot, at high pressure. It is the pump for the whole loop.'],
 terminals:['Compressor terminal cover','Common, start and run connect under this cap. Power off and capacitor discharged before you lift it.'],
 coil:['Condenser coil','Hot vapor gives its heat to the outdoor air here, turns to liquid, then cools a few degrees more.'],
 fan:['Condenser fan','Pulls outdoor air in through the coil and throws the heat out the top.'],
 fanMotor:['Condenser fan motor','Hangs from the guard, shaft down. It runs on the small side of the dual capacitor.'],
 dischargeLine:['Discharge line','The hottest pipe on the system. High-pressure vapor on its way to the condenser.'],
 liquidLine:['Liquid line','Warm, high-pressure liquid leaving the condenser.'],
 suctionLine:['Suction line','Cool, low-pressure vapor on its way back to the compressor.'],
 lineSuction:['Suction line, insulated','The big line. Insulation keeps it from picking up heat and dripping water.'],
 lineLiquid:['Liquid line','The small line. It feels warm and it is full of high-pressure liquid.'],
 liquidValve:['Liquid service valve','The small valve. Close it to pump the system down. Gauges and hoses connect at its port.'],
 suctionValve:['Suction service valve','The big valve. The low-side gauge connects at its port.'],
 contactor:['Contactor','A switch worked by a 24-volt coil. The thermostat calls, it pulls in, and line power reaches the compressor and fan.'],
 plunger:['Contactor plunger','It moves in when the coil is energized.'],
 capacitor:['Dual run capacitor','Gives the motors their second push. It can hold a charge with the power off, so nobody touches it until it is drained through a resistor and tested.'],
 electrical:['Electrical compartment','High and low voltage meet here. Lock out, test, then touch.'],
 panel:['Service panel','Off for service, on to run. Airflow through the coil depends on it.'],
 louverFront:['Louvered side','Protects the coil and lets air in.'],louverLeft:['Louvered side','Protects the coil and lets air in.'],louverRight:['Louvered side','Protects the coil and lets air in.'],louverBack:['Louvered side','Protects the coil and lets air in.'],
 cabinet:['Cabinet','Sheet metal corner posts that hold the unit square.'],top:['Top and fan guard','Holds the motor and shapes the air leaving the fan.'],
 drier:['Filter drier','Catches grit and moisture in the liquid line. A temperature drop across it means it is plugging up.'],
 wall:['House wall','The line set passes through here, sleeved and sealed.'],
 txv:['Thermostatic expansion valve','Meters liquid into the coil. Pressure drops, some of it flashes, and it turns cold.'],
 orifice:['Fixed orifice','A small hole that meters refrigerant. It cannot adjust, so the charge has to be right.'],
 bulb:['Sensing bulb','Feels the suction line and tells the valve to open or close. Clamped tight and insulated.'],
 distributor:['Distributor','Splits the mix evenly so every circuit of the coil gets its share.'],
 evaporator:['Evaporator coil','Refrigerant boils here and takes heat out of the indoor air. Water condenses on it too.'],
 suctionHeader:['Suction header','Collects vapor from every circuit of the coil.'],
 coilLiquidStub:['Liquid connection','Where the liquid line reaches the coil.'],
 drainPan:['Drain pan and trap','Catches the water the coil takes out of the air. The trap keeps air from being pulled in.'],
 filter:['Air filter','Keeps dust off the coil. A plugged one starves the coil of air.'],
 blower:['Blower housing','Shapes the air so the wheel can push it into the duct.'],blowerWheel:['Blower wheel','Moves about 400 cubic feet of air a minute for each ton.'],blowerMotor:['Blower motor','Turns the wheel.'],
 controls:['Control board and transformer','Makes 24 volts and tells the blower when to run.'],
 airCabinet:['Air handler cabinet','Insulated so it does not sweat.'],coilDoor:['Coil door','Closed tight, or the blower pulls in air from the wrong place.'],blowerDoor:['Blower door','A safety switch may stop the blower when it is off.'],
 returnBox:['Return air box','Room air comes back here.'],supplyDuct:['Supply duct','Cooled air leaves here for the rooms.'],
 lowKnob:['Low-side valve','Blue. Opens the low side to the center hose.'],highKnob:['High-side valve','Red. Opens the high side to the center hose.']
});
})();
