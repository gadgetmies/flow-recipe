import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{$ as c,A as w,B as T,C as i,D as a,E as o,F as s,G as t,H as l,I as u,J as d,K as f,L as p,M as m,N as h,O as g,P as _,Q as v,R as y,S as b,T as x,U as S,V as C,W as n,X as r,Y as E,Z as D,_ as O,a as k,at as A,b as j,c as M,et as ee,f as N,g as te,h as P,i as ne,it as F,j as re,k as I,l as ie,m as ae,n as oe,nt as se,o as ce,ot as le,p as ue,q as de,r as fe,rt as pe,s as me,t as he,tt as ge,u as _e,v as et,w as L,x as tt,y as nt,z as rt}from"./index-IiIdvquq.js";function it(e){return se(`MuiToggleButton`,e)}var at=ge(`MuiToggleButton`,[`root`,`disabled`,`selected`,`standard`,`primary`,`secondary`,`sizeSmall`,`sizeMedium`,`sizeLarge`,`fullWidth`]);function ot(e){return se(`MuiToggleButtonGroup`,e)}var R=ge(`MuiToggleButtonGroup`,[`root`,`selected`,`horizontal`,`vertical`,`disabled`,`grouped`,`fullWidth`,`firstButton`,`lastButton`,`middleButton`]),z=e(le(),1),B=e(le());function V(e){return z.Children.toArray(e).filter(e=>z.isValidElement(e))}function st(e){return se(`MuiButtonGroup`,e)}var H=ge(`MuiButtonGroup`,[`root`,`contained`,`outlined`,`text`,`disableElevation`,`disabled`,`firstButton`,`fullWidth`,`horizontal`,`vertical`,`colorPrimary`,`colorSecondary`,`grouped`,`lastButton`,`middleButton`]),U=F(),W=(e,t)=>{let{ownerState:n}=e;return[{[`& .${H.grouped}`]:t.grouped},{[`& .${H.firstButton}`]:t.firstButton},{[`& .${H.lastButton}`]:t.lastButton},{[`& .${H.middleButton}`]:t.middleButton},t.root,t[n.variant],n.disableElevation===!0&&t.disableElevation,n.fullWidth&&t.fullWidth,n.orientation===`vertical`&&t.vertical]},ct=e=>{let{classes:t,color:n,disabled:r,disableElevation:i,fullWidth:a,orientation:o,variant:s}=e,c={root:[`root`,s,o,a&&`fullWidth`,i&&`disableElevation`,`color${d(n)}`],grouped:[`grouped`,r&&`disabled`],firstButton:[`firstButton`],lastButton:[`lastButton`],middleButton:[`middleButton`]};return v(c,st,t)},lt=D(`div`,{name:`MuiButtonGroup`,slot:`Root`,overridesResolver:W})(r(({theme:e})=>({display:`inline-flex`,borderRadius:(e.vars||e).shape.borderRadius,...e.focusVisible&&{[`& .${H.grouped}.${y.focusVisible}`]:{zIndex:1}},variants:[{props:{variant:`contained`},style:{boxShadow:(e.vars||e).shadows[2],[`& .${H.grouped}`]:{boxShadow:`none`,"&:hover":{boxShadow:`none`}},...e.focusVisible&&{[`& .${H.grouped}.${y.focusVisible}`]:{boxShadow:e.focusVisible.boxShadow}}}},{props:{disableElevation:!0},style:{boxShadow:`none`}},{props:{fullWidth:!0},style:{width:`100%`}},{props:{orientation:`vertical`},style:{flexDirection:`column`,[`& .${H.lastButton},& .${H.middleButton}`]:{borderTopRightRadius:0,borderTopLeftRadius:0},[`& .${H.firstButton},& .${H.middleButton}`]:{borderBottomRightRadius:0,borderBottomLeftRadius:0}}},{props:{orientation:`horizontal`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderTopRightRadius:0,borderBottomRightRadius:0},[`& .${H.lastButton},& .${H.middleButton}`]:{borderTopLeftRadius:0,borderBottomLeftRadius:0}}},{props:{variant:`text`,orientation:`horizontal`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderRight:e.vars?`1px solid ${e.alpha(e.vars.palette.common.onBackground,.23)}`:`1px solid ${e.palette.mode===`light`?`rgba(0, 0, 0, 0.23)`:`rgba(255, 255, 255, 0.23)`}`,[`&.${H.disabled}`]:{borderRight:`1px solid ${(e.vars||e).palette.action.disabled}`}}}},{props:{variant:`text`,orientation:`vertical`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderBottom:e.vars?`1px solid ${e.alpha(e.vars.palette.common.onBackground,.23)}`:`1px solid ${e.palette.mode===`light`?`rgba(0, 0, 0, 0.23)`:`rgba(255, 255, 255, 0.23)`}`,[`&.${H.disabled}`]:{borderBottom:`1px solid ${(e.vars||e).palette.action.disabled}`}}}},...Object.entries(e.palette).filter(S()).flatMap(([t])=>[{props:{variant:`text`,color:t},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderColor:e.alpha((e.vars||e).palette[t].main,.5)}}}]),{props:{variant:`outlined`,orientation:`horizontal`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderRightColor:`transparent`,"@media (hover: hover)":{"&:hover":{borderRightColor:`currentColor`}}},[`& .${H.lastButton},& .${H.middleButton}`]:{marginLeft:-1}}},{props:{variant:`outlined`,orientation:`vertical`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderBottomColor:`transparent`,"@media (hover: hover)":{"&:hover":{borderBottomColor:`currentColor`}}},[`& .${H.lastButton},& .${H.middleButton}`]:{marginTop:-1}}},{props:{variant:`contained`,orientation:`horizontal`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderRight:`1px solid ${(e.vars||e).palette.grey[400]}`,[`&.${H.disabled}`]:{borderRight:`1px solid ${(e.vars||e).palette.action.disabled}`}}}},{props:{variant:`contained`,orientation:`vertical`},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderBottom:`1px solid ${(e.vars||e).palette.grey[400]}`,[`&.${H.disabled}`]:{borderBottom:`1px solid ${(e.vars||e).palette.action.disabled}`}}}},...Object.entries(e.palette).filter(S([`dark`])).map(([t])=>({props:{variant:`contained`,color:t},style:{[`& .${H.firstButton},& .${H.middleButton}`]:{borderColor:(e.vars||e).palette[t].dark}}}))],[`& .${H.grouped}`]:{minWidth:40}}))),ut=z.forwardRef(function(e,t){let n=E({props:e,name:`MuiButtonGroup`}),{children:r,className:i,color:a=`primary`,component:o=`div`,disabled:s=!1,disableElevation:c=!1,disableFocusRipple:l=!1,disableRipple:d=!1,fullWidth:f=!1,orientation:m=`horizontal`,size:h=`medium`,variant:g=`outlined`,..._}=n,v={...n,color:a,component:o,disabled:s,disableElevation:c,disableFocusRipple:l,disableRipple:d,fullWidth:f,orientation:m,size:h,variant:g},y=ct(v),b=z.useMemo(()=>({className:y.grouped,color:a,disabled:s,disableElevation:c,disableFocusRipple:n.disableFocusRipple,disableRipple:n.disableRipple,fullWidth:f,size:h,variant:g}),[a,s,c,n.disableFocusRipple,n.disableRipple,f,h,g,y.grouped]),x=V(r),S=x.length,C=e=>{let t=e===0,n=e===S-1;return t&&n?``:t?y.firstButton:n?y.lastButton:y.middleButton};return U.jsx(lt,{as:o,role:`group`,className:pe(y.root,i),ref:t,ownerState:v,..._,children:U.jsx(p.Provider,{value:b,children:x.map((e,t)=>U.jsx(u.Provider,{value:C(t),children:e},e.key))})})}),dt=z.createContext({}),ft=z.createContext(void 0),G=z.forwardRef(function(e,t){let{children:n,disabled:r=!1,selected:i=!1,value:o}=e,s=a(),c=L({id:o,ref:t,disabled:r,selected:i}),l=s.getItemMap().size===0&&i?0:c.tabIndex;return z.cloneElement(z.Children.only(n),{...c,tabIndex:n.props.tabIndex??l})}),pt=e=>{let{classes:t,fullWidth:n,selected:r,disabled:i,size:a,color:o}=e,s={root:[`root`,r&&`selected`,i&&`disabled`,n&&`fullWidth`,`size${d(a)}`,o]};return v(s,it,t)},mt=D(n,{name:`MuiToggleButton`,slot:`Root`,overridesResolver:(e,t)=>{let{ownerState:n}=e;return[t.root,t[`size${d(n.size)}`]]}})(r(({theme:e})=>({...e.typography.button,borderRadius:(e.vars||e).shape.borderRadius,padding:11,border:`1px solid ${(e.vars||e).palette.divider}`,color:(e.vars||e).palette.action.active,[`&.${at.disabled}`]:{color:(e.vars||e).palette.action.disabled,border:`1px solid ${(e.vars||e).palette.action.disabledBackground}`},"&:hover":{textDecoration:`none`,backgroundColor:e.alpha((e.vars||e).palette.text.primary,(e.vars||e).palette.action.hoverOpacity),"@media (hover: none)":{backgroundColor:`transparent`}},variants:[{props:{color:`standard`},style:{[`&.${at.selected}`]:{color:(e.vars||e).palette.text.primary,backgroundColor:e.alpha((e.vars||e).palette.text.primary,(e.vars||e).palette.action.selectedOpacity),"&:hover":{backgroundColor:e.alpha((e.vars||e).palette.text.primary,`${(e.vars||e).palette.action.selectedOpacity} + ${(e.vars||e).palette.action.hoverOpacity}`),"@media (hover: none)":{backgroundColor:e.alpha((e.vars||e).palette.text.primary,(e.vars||e).palette.action.selectedOpacity)}}}}},...Object.entries(e.palette).filter(S()).map(([t])=>({props:{color:t},style:{[`&.${at.selected}`]:{color:(e.vars||e).palette[t].main,backgroundColor:e.alpha((e.vars||e).palette[t].main,(e.vars||e).palette.action.selectedOpacity),"&:hover":{backgroundColor:e.alpha((e.vars||e).palette[t].main,`${(e.vars||e).palette.action.selectedOpacity} + ${(e.vars||e).palette.action.hoverOpacity}`),"@media (hover: none)":{backgroundColor:e.alpha((e.vars||e).palette[t].main,(e.vars||e).palette.action.selectedOpacity)}}}}})),{props:{fullWidth:!0},style:{width:`100%`}},{props:{size:`small`},style:{padding:7,fontSize:e.typography.pxToRem(13)}},{props:{size:`large`},style:{padding:15,fontSize:e.typography.pxToRem(15)}}]}))),ht=z.forwardRef(function(e,t){let{value:n,isRovingTabIndex:r,...i}=z.useContext(dt),a=z.useContext(ft),o=ee({...i,selected:function(e,t){return t===void 0||e===void 0?!1:Array.isArray(t)?t.includes(e):e===t}(e.value,n)},e),s=E({props:o,name:`MuiToggleButton`}),{children:c,className:l,color:u=`standard`,disabled:d=!1,disableFocusRipple:f=!1,fullWidth:p=!1,onChange:m,onClick:h,selected:g,size:_=`medium`,value:v,...y}=s,b={...s,color:u,disabled:d,disableFocusRipple:f,fullWidth:p,size:_},x=pt(b),S=e=>{h&&(h(e,v),e.defaultPrevented)||m&&m(e,v)},C=a||``,w=U.jsx(mt,{className:pe(i.className,x.root,l,C),internalNativeButton:!0,disabled:d,focusRipple:!f,ref:r?void 0:t,onClick:S,onChange:m,value:v,ownerState:b,"aria-pressed":g,...y,children:c});return r?U.jsx(G,{disabled:d,selected:g,ref:t,value:v,children:w}):w}),gt=e=>{let{classes:t,orientation:n,fullWidth:r,disabled:i}=e;return v({root:[`root`,n,r&&`fullWidth`],grouped:[`grouped`,i&&`disabled`],firstButton:[`firstButton`],lastButton:[`lastButton`],middleButton:[`middleButton`]},ot,t)},_t=D(`div`,{name:`MuiToggleButtonGroup`,slot:`Root`,overridesResolver:(e,t)=>{let{ownerState:n}=e;return[{[`& .${R.grouped}`]:t.grouped},{[`& .${R.firstButton}`]:t.firstButton},{[`& .${R.lastButton}`]:t.lastButton},{[`& .${R.middleButton}`]:t.middleButton},t.root,n.orientation===`vertical`&&t.vertical,n.fullWidth&&t.fullWidth]}})(r(({theme:e})=>({display:`inline-flex`,borderRadius:(e.vars||e).shape.borderRadius,...e.focusVisible&&{[`& .${R.grouped}.${de.focusVisible}`]:{zIndex:1}},variants:[{props:{orientation:`vertical`},style:{flexDirection:`column`,[`& .${R.grouped}`]:{[`&.${R.selected} + .${R.grouped}.${R.selected}`]:{borderTop:0,marginTop:0}},[`& .${R.firstButton},& .${R.middleButton}`]:{borderBottomLeftRadius:0,borderBottomRightRadius:0},[`& .${R.lastButton},& .${R.middleButton}`]:{marginTop:-1,borderTop:`1px solid transparent`,borderTopLeftRadius:0,borderTopRightRadius:0},[`& .${R.lastButton}.${at.disabled},& .${R.middleButton}.${at.disabled}`]:{borderTop:`1px solid transparent`}}},{props:{fullWidth:!0},style:{width:`100%`}},{props:{orientation:`horizontal`},style:{[`& .${R.grouped}`]:{[`&.${R.selected} + .${R.grouped}.${R.selected}`]:{borderLeft:0,marginLeft:0}},[`& .${R.firstButton},& .${R.middleButton}`]:{borderTopRightRadius:0,borderBottomRightRadius:0},[`& .${R.lastButton},& .${R.middleButton}`]:{marginLeft:-1,borderLeft:`1px solid transparent`,borderTopLeftRadius:0,borderBottomLeftRadius:0},[`& .${R.lastButton}.${at.disabled},& .${R.middleButton}.${at.disabled}`]:{borderLeft:`1px solid transparent`}}}]}))),en=z.forwardRef(function(e,t){let n=E({props:e,name:`MuiToggleButtonGroup`}),{children:r,className:i,color:a=`standard`,disabled:s=!1,exclusive:l=!1,fullWidth:u=!1,onChange:d,orientation:f=`horizontal`,size:p=`medium`,value:m,...h}=n,g={...n,disabled:s,fullWidth:u,orientation:f,size:p},_=gt(g),v=c(),y=z.useCallback((e,t)=>{if(!d)return;let n=m&&m.indexOf(t),r;m&&n>=0?(r=m.slice()).splice(n,1):r=m?m.concat(t):[t],d(e,r)},[d,m]),b=z.useCallback((e,t)=>{d&&d(e,m===t?null:t)},[d,m]),S=z.useMemo(()=>({className:_.grouped,onChange:l?b:y,value:m,size:p,fullWidth:u,color:a,disabled:s,isRovingTabIndex:!0}),[_.grouped,l,b,y,m,p,u,a,s]),C=V(r),w=C.length,T=e=>{let t=e===0,n=e===w-1;return t&&n?``:t?_.firstButton:n?_.lastButton:_.middleButton},D=x({orientation:f,isRtl:v}),O=D.getContainerProps(t,h.onFocus,h.onKeyDown);return U.jsx(_t,{role:`group`,className:pe(_.root,i),ownerState:g,...h,...O,children:U.jsx(o.Provider,{value:D,children:U.jsx(dt.Provider,{value:S,children:C.map((e,t)=>U.jsx(ft.Provider,{value:T(t),children:e},e.key))})})})}),tn=t(U.jsx(`path`,{d:`m6 18 8.5-6L6 6zM16 6v12h2V6z`}),`SkipNext`),nn={g:1,gram:1,grams:1,kg:1e3,kilogram:1e3,kilograms:1e3,mg:.001,milligram:.001,milligrams:.001},rn={ml:1,milliliter:1,milliliters:1,millilitre:1,millilitres:1,cl:10,dl:100,deciliter:100,deciliters:100,l:1e3,liter:1e3,liters:1e3,litre:1e3,litres:1e3,tsp:5,teaspoon:5,teaspoons:5,tbsp:15,tablespoon:15,tablespoons:15,cup:240,cups:240,oz:29.57,"fl-oz":29.57,floz:29.57},an=new Set([`pieces`,`piece`,`pcs`,`pc`,`units`,`unit`,`portion`,`portions`,`slices`,`slice`,`dash`,`dashes`]),on={s:1,sec:1,secs:1,second:1,seconds:1,min:60,mins:60,minute:60,minutes:60,h:3600,hr:3600,hour:3600,hours:3600},sn={ml:`ml`,cl:`cl`,dl:`dl`,l:`l`,tsp:`tsp`,tbsp:`tbsp`,cup:`cup`};function K(e){return String(e||``).trim().toLowerCase()}function q(e){return K(e)in nn}function cn(e){return K(e)in rn}function ln(e){return an.has(K(e))}function un(e){return K(e)in on}function dn(e){let t=K(e);if(t in nn)return nn[t]===1?`g`:nn[t]===1e3?`kg`:`mg`;if(t in rn){let e=rn[t],n=Object.entries(sn).find(([t])=>rn[t]===e);return n?n[1]:t}return t in on?on[t]===1?`seconds`:on[t]===60?`minutes`:`hours`:t===`celcius`||t===`celsius`||t===`c`||t===`°c`?`celsius`:t===`fahrenheit`||t===`f`||t===`°f`?`fahrenheit`:t===`percent`||t===`%`?`percent`:t===`pcs`||t===`pc`||t===`piece`?`pieces`:t}function fn({number:e,unit:t}){let n=Number(e),r=K(t);if(r in nn){let e=n*nn[r];return e>=1e3&&Number.isInteger(e/1e3)?{number:e/1e3,unit:`kg`}:{number:e,unit:`g`}}return r in rn,{number:n,unit:dn(r)}}function pn({number:e,unit:t}){let n=K(t);return n in nn?{number:Number(e)*nn[n],unit:`g`}:n in rn?{number:Number(e)*rn[n],unit:`ml`}:null}function mn({number:e,unit:t}){let n=on[K(t)];if(n===void 0)throw Error(`Unknown time unit '${t}'`);return Number(e)*n}function hn({number:e,unit:t}){let n=K(t);return n===`fahrenheit`||n===`f`||n===`°f`?(Number(e)-32)*5/9:Number(e)}var gn=[{type:`bowl`,count:4,capacity:{number:4,unit:`l`},kept:`cupboard`,forMeasured:!0},{type:`large-bowl`,count:1,capacity:{number:8,unit:`l`},kept:`cupboard`},{type:`cup`,count:12,capacity:{number:.3,unit:`l`},kept:`cupboard`,forMeasured:!0},{type:`jug`,name:`measuring jug`,count:1,capacity:{number:1,unit:`l`},kept:`cupboard`,measures:{kind:`volume`,min:50,max:1e3,holds:!0,soil:`rinse`}},{type:`plate`,count:6,capacity:null,kept:`cupboard`},{type:`serving-plate`,count:2,capacity:null,kept:`cupboard`},{type:`baking-sheet`,count:4,capacity:{number:16,unit:`bun`},kept:`bakeware`},{type:`baking-tin`,count:1,capacity:{number:1,unit:`cake`},kept:`bakeware`},{type:`cake-mould`,count:1,capacity:{number:1,unit:`cake`},kept:`bakeware`},{type:`square-dish`,count:1,capacity:null,kept:`cupboard`},{type:`shallow-dish`,count:1,capacity:null,kept:`cupboard`},{type:`cooling-rack`,count:2,capacity:{number:32,unit:`bun`},kept:`bakeware`},{type:`pot`,count:2,capacity:{number:4,unit:`l`},kept:`pots`},{type:`pan`,count:2,capacity:null,kept:`pots`},{type:`casserole`,count:1,capacity:null,kept:`pots`},{type:`saucepan`,count:2,capacity:{number:2,unit:`l`},kept:`pots`},{type:`tray`,count:3,capacity:null,kept:`cupboard`},{type:`ramekin`,count:6,capacity:null,kept:`bakeware`},{type:`side-plate`,count:6,capacity:null,kept:`cupboard`},{type:`dinner-plate`,count:6,capacity:null,kept:`cupboard`},{type:`dessert-plate`,count:6,capacity:null,kept:`cupboard`},{type:`mixing-glass`,count:1,capacity:{number:2,unit:`drink`},kept:`glassware`},{type:`rocks-glass`,count:6,capacity:{number:1,unit:`drink`},kept:`glassware`},{type:`whisk`,count:1,capacity:null,kept:`drawer`},{type:`spatula`,count:2,capacity:null,kept:`drawer`},{type:`frosting-spatula`,count:1,capacity:null,kept:`drawer`},{type:`spoon`,count:6,capacity:null,kept:`drawer`},{type:`fork`,count:6,capacity:null,kept:`drawer`},{type:`knife`,count:2,capacity:null,kept:`knife-block`},{type:`pastry-brush`,count:1,capacity:null,kept:`drawer`},{type:`grater`,count:1,capacity:null,kept:`drawer`},{type:`peeler`,count:1,capacity:null,kept:`drawer`},{type:`sieve`,count:1,capacity:null,kept:`drawer`},{type:`measuring-spoon`,name:`measuring spoons`,count:1,capacity:null,kept:`drawer`,measures:{kind:`volume`,min:1,max:15,units:[`tsp`,`tbsp`],soil:`rinse`}},{type:`strainer`,count:1,capacity:null,kept:`bar-drawer`},{type:`bar-spoon`,count:1,capacity:null,kept:`bar-drawer`},{type:`jigger`,count:1,capacity:null,kept:`bar-drawer`,measures:{kind:`volume`,min:10,max:60,units:[`oz`],soil:`rinse`}},{type:`fruit-baller`,count:1,capacity:null,kept:`drawer`},{type:`blender`,count:1,capacity:null,kept:`appliances`},{type:`ladle`,count:1,capacity:null,kept:`drawer`},{type:`colander`,count:1,capacity:null,kept:`cupboard`},{type:`food-mill`,count:1,capacity:null,kept:`appliances`},{type:`tongs`,count:1,capacity:null,kept:`drawer`},{type:`kitchen-scale`,count:1,capacity:null,kept:`appliances`,measures:{kind:`mass`,min:2,max:5e3,soil:`none`}},{type:`precision-scale`,count:1,capacity:null,kept:`appliances`,measures:{kind:`mass`,min:.1,max:20,soil:`none`}},{type:`towel`,count:3,capacity:null,kept:`linen`},{type:`parchment-paper`,count:20,capacity:null,consumable:!0,kept:`bakeware`},{type:`cling-film`,count:20,capacity:null,consumable:!0,kept:`wrap-drawer`},{type:`cover`,count:3,capacity:null,kept:`wrap-drawer`},{type:`kitchen-paper`,count:20,capacity:null,consumable:!0,kept:`wrap-drawer`}];function _n(){return{tools:gn.map(e=>({...e,capacity:e.capacity?{...e.capacity}:null,...e.measures?{measures:{...e.measures,...e.measures.units?{units:[...e.measures.units]}:{}}}:{}})),appliances:[{type:`oven`,slots:2,modes:!0,modeSwitchSeconds:600},{type:`microwave`,slots:1,modes:!1,modeSwitchSeconds:0},{type:`hob`,slots:4,modes:!1,modeSwitchSeconds:0}],stations:[{type:`sink`,count:1,area:null},{type:`counter`,count:2,area:40},{type:`bar`,count:1,area:null},{type:`hob`,count:1,area:null},{type:`oven`,count:1,area:null}],holding:[{type:`fridge`,slots:6,keeps:`cold`,maxHold:86400},{type:`freezer`,slots:2,keeps:`cold`,maxHold:2592e3}],cleaning:{rinseSeconds:20,washSeconds:90,dishwasher:null}}}function er(e,t={}){let n=JSON.parse(JSON.stringify(e)),r=(e,r=`type`)=>{if(t[e])for(let i of t[e]){let t=n[e].findIndex(e=>e[r]===i[r]);t>=0?n[e][t]={...n[e][t],...i}:n[e].push({...i})}};return r(`tools`),r(`appliances`),r(`stations`),r(`holding`),t.cleaning&&(n.cleaning={...n.cleaning,...t.cleaning}),n}function tr(e,t){let n=e.tools.find(e=>e.type===t);return n?n.count:0}function nr(e,t){let n=e.tools.find(e=>e.type===t);return n&&n.capacity?n.capacity:null}var rr=1,ir=3,ar=4;function J(e,t){return e.hasAttribute(t)?e.getAttribute(t):null}function or(e,t){let n=J(e,t);if(n===null||n.trim()===``)return null;let r=Number(n);if(Number.isNaN(r))throw Error(`Attribute ${t}="${n}" on <${e.nodeName}> is not a number`);return r}function sr(e,t,n){let r=J(e,t);if(r===null)return n;let i=r.trim().toLowerCase();return i===`true`||i===`1`}function cr(e,t){let n=[],r=e.childNodes;for(let e=0;e<r.length;e++){let i=r[e];i.nodeType===rr&&(t===void 0||i.nodeName===t)&&n.push(i)}return n}function Y(e,t){return cr(e,t)[0]||null}function lr(e){let t=``,n=e.childNodes;for(let e=0;e<n.length;e++){let r=n[e];(r.nodeType===ir||r.nodeType===ar)&&(t+=r.textContent)}return ur(t)}function ur(e){return String(e||``).replace(/\s+/g,` `).trim()}function dr(e){let t={number:or(e,`number`)},n=J(e,`unit`);return n!==null&&n.trim()!==``&&(t.unit=dn(n)),t}function fr(e){let t=Y(e,`numeric-value`);if(t)return dr(t);let n=Y(e,`text-content`);return{text:n?ur(n.textContent):``}}function pr(e){let t={};for(let n of cr(e,`option`)){let r=J(n,`name`);if(!r)throw Error(`<option> without a name in <${e.nodeName}>`);t[r]=fr(n)}return t}function mr(e){let t={};if(!e)return t;for(let n of cr(e,`property`)){let e=J(n,`name`);if(!e)throw Error(`<property> without a name`);let r=Y(n,`numeric-value`),i=Y(n,`text-content`),a=J(n,`value`),o={};a!==null&&(o.value=a),r?Object.assign(o,dr(r)):i&&(o.value=ur(i.textContent)),t[e]=o}return t}function hr(e){let t=J(e,`ref`);if(!t)throw Error(`<input> without a ref`);return{ref:t,amount:or(e,`amount`),text:lr(e)||null}}function gr(e){let t=J(e,`ref`);if(!t)throw Error(`<tool> reference without a ref`);let n=or(e,`amount`),r=or(e,`qty`);return{ref:t,reserved:sr(e,`reserved`,!1),amount:n===null?1:n,soil:J(e,`soil`),qty:r===null?1:r}}function _r(e){let t=J(e,`id`);if(!t)throw Error(`<output> without an id`);let n=or(e,`hold`),r=or(e,`volume`);return{id:t,name:lr(e)||null,amount:or(e,`amount`),unit:J(e,`unit`),hold:n===null?null:mn({number:n,unit:J(e,`hold-unit`)||`minutes`}),volume:r===null?null:{number:r,unit:dn(J(e,`volume-unit`)||`l`)},final:sr(e,`final`,!1)}}function ei(e,t){let n=e.find(e=>e.ref===t.ref);n?(n.amount===null&&t.amount!==null&&(n.amount=t.amount),n.text===null&&t.text!==null&&(n.text=t.text)):e.push(t)}function ti(e,t){let n=e.find(e=>e.ref===t.ref);n?(n.reserved=n.reserved||t.reserved,n.soil===null&&(n.soil=t.soil),n.qty=Math.max(n.qty,t.qty)):e.push(t)}function ni(e,t,n){if(e.some(e=>e.id===t.id))throw Error(`Task '${n}' declares output '${t.id}' twice`);e.push(t)}function ri(e,t){let n=J(t,`ref`);if(!n)throw Error(`<tool> reference without a ref`);e.some(e=>e.ref===n)||e.push({ref:n,name:J(t,`name`)||lr(t)||null})}function ii(e,t){let n=[],r=e.childNodes;for(let e=0;e<r.length;e++){let i=r[e];if(i.nodeType===ir||i.nodeType===ar){let e=ur(i.textContent);e&&n.push({text:e})}else if(i.nodeType===rr)switch(i.nodeName){case`input`:{let e=hr(i);ei(t.inputs,e),n.push(e.amount===null?{input:e.ref}:{input:e.ref,amount:e.amount});break}case`tool`:{let e=gr(i);ti(t.tools,e),n.push({tool:e.ref});break}case`output`:{let e=_r(i);ni(t.outputs,e,t.id),n.push({output:e.id});break}case`option`:{let e=J(i,`name`);if(!e)throw Error(`<option> without a name in <instructions> of task '${t.id}'`);(Y(i,`numeric-value`)||Y(i,`text-content`)||!(e in t.options))&&(t.options[e]=fr(i)),n.push({option:e});break}default:throw Error(`Unexpected <${i.nodeName}> in <instructions> of task '${t.id}'`)}}return n}function ai(e,t){let n=J(e,`operation`),r=t.nextIndex(),i=J(e,`id`)||`${t.recipeId}:t${r}`;if(!n)throw Error(`Task '${i}' has no operation`);if(n===`batch`||Y(e,`tasks`))throw si(e,t,null,i);let a={id:i,operation:n,options:{},inputs:[],tools:[],outputs:[],returnsTools:[],instructions:null,requires:function(e){return ur(e).split(` `).filter(Boolean)}(J(e,`requires`))},o=[];for(let t of cr(e))switch(t.nodeName){case`options`:Object.assign(a.options,pr(t));break;case`inputs`:for(let e of cr(t,`input`))ei(a.inputs,hr(e));break;case`input`:ei(a.inputs,hr(t));break;case`tools`:for(let e of cr(t,`tool`))ti(a.tools,gr(e));break;case`tool`:ti(a.tools,gr(t));break;case`outputs`:for(let e of cr(t))if(e.nodeName===`output`)ni(a.outputs,_r(e),i);else if(e.nodeName===`tool`)ri(a.returnsTools,e);else throw Error(`Unexpected <${e.nodeName}> in <outputs> of task '${i}'`);break;case`output`:ni(a.outputs,_r(t),i);break;case`instructions`:o.push(t);break;default:throw Error(`Unexpected <${t.nodeName}> in task '${i}'`)}if(o.length>0){a.instructions=[];for(let e of o)a.instructions.push(...ii(e,a))}return a}function oi(e,t){let n=t.nextIndex(),r=J(e,`id`)||`${t.recipeId}:join${n}`,i=[];for(let n of cr(e))if(n.nodeName===`task`)i.push(ai(n,t));else if(n.nodeName===`batch`)throw si(n,t,r);else throw Error(`Unexpected <${n.nodeName}> in join '${r}'`);if(i.length===0)throw Error(`Join '${r}' has no tasks`);let a=new Set,o=new Set,s=[],c=[],l=[],u=[];for(let e of i){for(let t of e.inputs)a.has(t.ref)||ei(s,{...t}),o.add(t.ref);for(let t of e.tools)ti(c,{...t});for(let t of e.returnsTools)l.some(e=>e.ref===t.ref)||l.push({...t});for(let t of e.requires)u.includes(t)||u.push(t);for(let t of e.outputs)a.add(t.id)}let d=[];return i.forEach((e,t)=>{let n=i.slice(t+1);for(let t of e.outputs)n.some(e=>e.inputs.some(e=>e.ref===t.id))||d.push({...t})}),{id:r,operation:`join`,options:{},inputs:s,tools:c,outputs:d,returnsTools:l,instructions:null,requires:u,steps:i}}function si(e,t,n,r){let i=r||J(e,`id`),a=e.nodeName===`batch`?`<batch> element`:`<task operation="batch"> with nested <tasks>`,o=n?` inside '${n}'`:``,s=cr(e,`tasks`).flatMap(e=>cr(e,`task`)).map(e=>J(e,`id`)||J(e,`operation`));return Error(`Recipe '${t.recipeId}': ${i?`task '${i}'`:`an unnamed task`} is a legacy ${a}${o}`+(s.length?` wrapping ${s.join(`, `)}`:``)+`; batches are not supported by format v2, migrate it to a unit stream (unit="…" on the outputs, see SCHEDULING.spec.md §10.1)`)}function ci(e){let t=J(e,`id`);if(!t)throw Error(`<ingredient> without an id`);return{id:t,name:lr(e)||t,properties:mr(Y(e,`properties`))}}function li(e){let t=J(e,`id`);if(!t)throw Error(`<tool> definition without an id`);let n=mr(Y(e,`properties`)),r=n.capacity,i=r&&r.number!==void 0&&r.number!==null?{number:r.number,unit:r.unit===void 0?null:r.unit}:null;return{id:t,name:lr(e)||t,type:J(e,`type`)||t,capacity:i,properties:n}}function ui(e,{DOMParser:t,id:n}={}){if(typeof t!=`function`)throw Error(`parseRecipe needs a DOMParser constructor`);let r=new t().parseFromString(String(e),`text/xml`),i=r&&r.documentElement;if(!i)throw Error(`Recipe XML could not be parsed`);if(i.nodeName===`parsererror`)throw Error(`Recipe XML could not be parsed: ${ur(i.textContent)}`);if(i.nodeName!==`recipe`)throw Error(`Expected a <recipe> document, got <${i.nodeName}>`);let a=i.getElementsByTagName(`parsererror`);if(a.length>0)throw Error(`Recipe XML could not be parsed: ${ur(a[0].textContent)}`);let o=Y(i,`title`),s=o?ur(o.textContent):``,c=J(i,`id`)||n||function(e){return String(e||``).normalize(`NFKD`).replace(/[̀-ͯ]/g,``).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)}(s);if(!c)throw Error(`Recipe has no id and no title to derive one from`);let l=0,u={recipeId:c,nextIndex:()=>++l},d=Y(i,`ingredients`),f=Y(i,`tools`),p=Y(i,`tasks`);return{id:c,title:s,ref:J(i,`ref`),serving:function(e){if(!e)return null;let t=or(e,`hold`);return{temperature:J(e,`temperature`)||`ambient`,hold:t===null?null:mn({number:t,unit:J(e,`hold-unit`)||`minutes`})}}(Y(i,`serving`)),ingredients:d?cr(d,`ingredient`).map(ci):[],tools:f?cr(f,`tool`).map(li):[],tasks:p?function(e,t){let n=[];for(let r of cr(e))if(r.nodeName===`task`)n.push(ai(r,t));else if(r.nodeName===`join`)n.push(oi(r,t));else if(r.nodeName===`batch`)throw si(r,t,null);else throw Error(`Unexpected <${r.nodeName}> in <tasks>`);return n}(p,u):[]}}var di=1,fi=new Set([`fixed`,`per-unit`,`sub-linear`]),pi=new Set([`duration`,`formula:heat`,`formula:preheat`]),mi=new Set([`attended`,`monitored`,`unattended`]),hi=new Set([`none`,`units`,`team`]),gi=new Set([`never`,`units`,`anywhere`]),_i=new Set([`critical`,`timed`,`relaxed`]),ea=new Set([`none`,`rinse`,`wash`]),ta=new Set([`counter`,`hob`,`oven`,`sink`,`fridge`,`bar`]),na=new Set([`numeric`,`text`,`boolean`]);function ra(e,t,n=null){return e.hasAttribute(t)?e.getAttribute(t):n}function X(e,t,n){let r=ra(e,t);if(r===null||r===``)return n;let i=Number(r);return Number.isFinite(i)?i:n}function ia(e,t,n){let r=ra(e,t);return r===null?n:r===`true`||r===`1`}function aa(e,t,n,r){let i=ra(e,t);return i!==null&&n.has(i)?i:r}function oa(e,t){let n=[],r=e.childNodes;for(let e=0;e<r.length;e++){let i=r[e];i.nodeType===di&&i.nodeName===t&&n.push(i)}return n}function sa(e,t){return oa(e,t)[0]||null}function ca(e){let t=ra(e,`name`),n=sa(e,`title`),r=function(e){let t=sa(e,`timeline`),n=t?aa(t,`model`,fi,`fixed`):`fixed`,r=t?aa(t,`passive-from`,pi,null):null;return{model:n,active:t?X(t,`active`,0):0,perUnit:t?X(t,`per-unit`,0):0,passive:t?X(t,`passive`,0):0,passiveFrom:r,activeFrom:t?aa(t,`active-from`,new Set([`duration`]),null):null}}(e),i=aa(e,`attention`,mi,r.passive>0||r.passiveFrom!==null?`unattended`:`attended`),a=aa(e,`divisible`,hi,r.model===`per-unit`?`units`:`none`),o=aa(e,`preemptible`,gi,r.model===`per-unit`?`units`:`never`),s=(ra(e,`requires`)||``).split(/\s+/).filter(Boolean);return{name:t,title:n?String(n.textContent||``).trim():t,minInputs:X(e,`min-inputs`,0),maxInputs:X(e,`max-inputs`,null),minOutputs:X(e,`min-outputs`,1),maxOutputs:X(e,`max-outputs`,null),requiresTools:ia(e,`requires-tools`,!1),options:function(e){let t={},n=sa(e,`options`);if(!n)return t;for(let e of oa(n,`option`)){let n=ra(e,`name`);n&&(t[n]={required:ia(e,`required`,!1),type:aa(e,`type`,na,`numeric`),defaultUnit:ra(e,`default-unit`)??ra(e,`unit`)??null})}return t}(e),time:r,attention:i,checkInterval:i===`monitored`?X(e,`check-interval`,120):null,checkDuration:i===`monitored`?X(e,`check-duration`,10):null,divisible:a,minChunk:X(e,`min-chunk`,180),maxPeople:a===`team`?X(e,`max-people`,2):X(e,`max-people`,1),speedup:X(e,`speedup`,1),preemptible:o,resumeCost:X(e,`resume-cost`,20),completion:function(e){let t=sa(e,`completion`);return{urgency:t?aa(t,`urgency`,_i,`relaxed`):`relaxed`,early:t?X(t,`early`,0):0,late:t?X(t,`late`,300):300,duration:t?X(t,`duration`,30):30}}(e),soil:aa(e,`soil`,ea,`rinse`),station:aa(e,`station`,ta,`counter`),tedium:X(e,`tedium`,1),requires:s,expand:ra(e,`expand`)||null}}function la(e,{DOMParser:t}={}){if(typeof t!=`function`)throw Error(`loadCatalogue needs a DOMParser constructor`);let n=new t().parseFromString(String(e),`text/xml`).getElementsByTagName(`operation`),r={};for(let e=0;e<n.length;e++){let t=ca(n[e]);t.name&&(r[t.name]=t)}return r}function ua(e,t={}){if(!e)return``;if(e.number===void 0||e.number===null)return e.text===void 0?``:String(e.text);let n=Number(e.number),r=e.unit?String(e.unit):``;if(!r)return`${n}`;if(t.units===`imperial`&&(q(r)||cn(r)))return function(e,t){let n=pn({number:e,unit:t});if(n.unit===`g`){let e=n.number/da;return e>=16?`${ha(e/16,[.25,.5,.75])} lb`:e>=1?`${ha(e,[.25,.5,.75])} oz`:`${Math.max(.05,Math.round(e*20)/20)} oz`}let r=n.number,i=dn(t);if(i===`oz`||i===`fl-oz`||i===`floz`)return`${ha(r/ma,[.25,.5,.75])} fl oz`;if(r<3*fa-1e-6){let e=ha(r/fa,[.25,.5,.75]);return`${e===`0`?`1/4`:e} tsp`}if(r<pa/4-1e-6)return`${ha(r/(3*fa),[.5])} tbsp`;let a=ha(r/pa,[.25,1/3,.5,2/3,.75]);return`${a} ${a===`1`||/^\d\/\d$/.test(a)?`cup`:`cups`}`}(n,r);if(t.units===`imperial`&&dn(r)===`celsius`)return`${Math.round(n*9/5/5+6.4)*5} °F`;if(q(r)||cn(r)){let e=fn({number:n,unit:r});return`${e.number} ${e.unit}`}if(un(r)){let e=dn(r);return`${n} ${n===1?e.replace(/s$/,``):e}`}if(ln(r))return`${n}`;let i=dn(r);return i===`celsius`?`${n} °C`:i===`fahrenheit`?`${n} °F`:i===`percent`?`${n} %`:`${n} ${r}`}var da=28.3495,fa=4.92892,pa=236.588,ma=29.5735;function ha(e,t){let n=Math.floor(e),r={d:1/0,f:0};for(let i of[0,...t,1]){let t=Math.abs(e-n-i);t<r.d-1e-9&&(r={d:t,f:i})}let i=r.f===1?n+1:n,a=r.f===1?0:r.f,o=a?{.25:`1/4`,[1/3]:`1/3`,.5:`1/2`,[2/3]:`2/3`,.75:`3/4`}[a]:``;return i&&o?`${i} ${o}`:o||`${i}`}function ga(e){return String(e).replace(/\s+/g,` `).replace(/\s+([,.;:!?)])/g,`$1`).replace(/\(\s+/g,`(`).trim()}function _a(e){let t=e.filter(e=>e!=null&&e!==``);return t.length<=1?t.join(``):`${t.slice(0,-1).join(`, `)} & ${t[t.length-1]}`}var eo=class{constructor(e,t,n,r={},i=null){this.task=e||{},this.recipe=t||{},this.catalogue=n||{},this.prefs=r||{},this.measuring=i,this.names=function(e){let t=new Map,n=(e,n)=>{e&&!t.has(e)&&t.set(e,n||null)},r=e=>{for(let t of e.outputs||[])n(t.id,t.name);for(let t of e.returnsTools||[])t.name&&n(t.ref,t.name);for(let t of e.tools||[])t.name&&n(t.ref,t.name);for(let t of e.steps||[])r(t)};if(e){for(let t of e.ingredients||[])n(t.id,t.name);for(let t of e.tools||[])n(t.id,t.name);for(let t of e.tasks||[])r(t)}return t}(t),this.operation=this.catalogue[this.task.operation]||null}name(e){return e==null?``:this.names.get(e)||String(e)}inputs(){return this.task.inputs||[]}inputName(e){let t=this.inputs()[e];return t?this.name(t.ref):``}input(e){let t=this.inputs()[e];if(!t)return``;let n=this.name(t.ref);return t.amount!==null&&t.amount!==void 0?`${t.amount} ${ro(n,Number(t.amount))}`:ao(n)}output(e){let t=(this.task.outputs||[])[e];return!t||!t.name?``:ao(Number(t.amount)>1?ro(t.name,Number(t.amount)):t.name)}inputList(){return this.inputs().map((e,t)=>this.input(t))}tool(e){let t=(this.task.tools||[])[e];if(!t)return``;let n=this.name(t.ref);return Number(t.qty)>1?`${t.qty} ${ro(n,Number(t.qty))}`:!n||io.test(n)?n:`${/^[aeiou]/i.test(n)?`an`:`a`} ${n}`}option(e){return(this.task.options||{})[e]||null}optionText(e){let t=this.option(e);if(!t)return``;let n=this.operation&&this.operation.options&&this.operation.options[e],r=t.unit||n&&n.defaultUnit||void 0;return ua(r?{...t,unit:r}:t,this.prefs)}optionNumber(e){let t=this.option(e);return t&&t.number!==void 0&&t.number!==null?`${t.number}`:``}title(){return this.operation&&this.operation.title||this.task.operation||``}},to=(...e)=>e.find(e=>e)||``,no={measure:e=>{if(e.measuring)return function(e,t){let n=Number(t.amount?.number),r=t.amount?dn(t.amount.unit??`pieces`):null,i=t.into?t.into.with?.length?`the ${t.into.name} with the ${function(e){let t=[...new Set(e)];return t.length<=1?t.join(``):`${t.slice(0,-1).join(`, `)} and ${t[t.length-1]}`}(t.into.with)}`:t.into.article===`the`?`the ${t.into.name}${t.into.forWhat?` for the ${t.into.forWhat}`:``}`:`a ${t.into.name}`:null;if(t.count)return`${!r||r===`pieces`||r===`units`||r===`unit`?`Count out ${n} ${ro(t.what,n)}`:`Measure ${n} ${n===1?r.replace(/(e?s)$/,``):r} of ${t.what}`}${i?` into ${i}`:``}.`;let a=ua(t.amount,e.prefs),o=t.instrument;return o&&o.kind===`mass`?`Weigh ${a} ${t.what}${i?` into ${i}`:``} on the ${o.name}.`:o&&o.holds?`Measure ${a} ${t.what} in the ${o.name}${i?` and pour it into ${i}`:``}.`:o?`Measure ${a} ${t.what} with the ${o.name}${i?` and pour it into ${i}`:``}.`:`Measure ${a} ${t.what}${i?` into ${i}`:``}.`}(e,e.measuring);let t=e.optionText(`amount`),n=`${t?`${t} `:``}${e.inputName(0)}`,r=e.inputName(1);if(r)return`Measure ${n} into ${ao(r)}`;let i=e.tool(0),a=e.tool(1);return`Measure ${n}${i?` into ${i}${a?` using ${a}`:``}`:``}`},heat:e=>e.option(`temperature`)?`Heat ${e.input(0)} to ${e.optionText(`temperature`)}`:`Heat ${e.input(0)} for ${e.optionText(`duration`)}`,rinse:e=>`Rinse ${e.input(0)} under cold water`,drain:e=>`Drain ${e.input(0)}${e.tool(0)?` through ${e.tool(0)}`:``}`,trim:e=>`Trim ${e.input(0)}`,"pat-dry":e=>`Pat ${e.input(0)} dry`,sear:e=>`Sear ${e.input(0)}${e.tool(0)?` in ${e.tool(0)}`:``}`,brown:e=>`Brown ${e.input(0)} for ${e.optionText(`duration`)}`,saute:e=>`Sauté ${e.input(0)} for ${e.optionText(`duration`)}`,deglaze:e=>`Deglaze ${e.input(0)} with ${e.input(1)}`,reduce:e=>`Reduce ${e.input(0)} for ${e.optionText(`duration`)}`,simmer:e=>`Simmer ${e.input(0)} for ${e.optionText(`duration`)}`,"cook-stirring":e=>`Cook ${e.input(0)}, stirring all the time`,"melt-over-water":e=>`Melt ${_a(e.inputList())} over barely simmering water`,"mount-butter":e=>`Whisk ${e.input(1)} into ${e.input(0)} a piece at a time`,"whisk-emulsion":e=>`Whisk ${_a(e.inputList())} into an emulsion`,whisk:e=>`Whisk ${_a(e.inputList())}`,"beat-in":e=>`Beat ${e.input(1)} into ${e.input(0)} a little at a time`,mill:e=>`Pass ${e.input(0)} through ${to(e.tool(0),`a food mill`)}`,pipe:e=>`Pipe ${e.input(0)} onto ${to(e.tool(0),e.input(1),`a sheet`)}`,rest:e=>`Leave ${e.input(0)} to rest for ${e.optionText(`duration`)}`,unmould:e=>`Turn ${e.input(0)} out onto ${to(e.tool(0),`a plate`)}`,plate:e=>`Put ${e.input(0)} on ${to(e.tool(0),`a plate`)}`,"preheat-oven":e=>`Set the oven to ${e.optionText(`temperature`)}`,crumble:e=>`Crumble ${e.input(0)}`,mix:e=>{let t=e.tool(0),n=e.tool(1);return`Mix ${_a(e.inputList())}${t?` with ${t}${n?` in ${n}`:``}`:``}`},incorporate:e=>{let[t,...n]=e.inputList();return n.length===0?`Mix ${t}`:`Incorporate ${_a(n)} into ${t}`},"mix-in-steps":e=>`Mix ${e.input(1)} to ${e.input(0)} in steps`,wait:e=>`Wait for ${e.optionText(`duration`)}`,raise:e=>`Raise ${ao(e.inputName(0))} for ${e.optionText(`duration`)}`,batch:()=>`Process in batches`,fill:e=>`Fill ${to(e.input(0),e.tool(0))}`,pour:e=>`Pour ${e.input(0)} into ${to(e.tool(0),e.input(1))}`,strain:e=>`Strain ${ao(e.inputName(0))} into ${to(e.tool(1),e.tool(0),e.input(1))}`,express:e=>`Express oils from ${e.input(0)} over ${to(e.input(1),e.tool(0))}`,spherify:e=>`Roll ${e.input(0)} into balls`,separate:e=>`Separate ${ao(e.inputName(0))}`,grease:e=>`Grease ${e.tool(0)} with ${ao(e.inputName(0))}`,stir:e=>`Stir ${e.input(0)}${e.tool(0)?` with ${e.tool(0)}`:``}`,muddle:e=>`Muddle ${e.input(0)}${e.tool(0)?` with ${e.tool(0)}`:``}`,peel:e=>`Peel ${e.input(0)}${e.tool(0)?` with ${e.tool(0)}`:``}`,soften:e=>`Soften ${e.input(0)}${e.tool(0)?` with ${e.tool(0)}`:``}`,ball:e=>`Carve out balls from ${e.input(0)}${e.tool(0)?` with ${e.tool(0)}`:``}`,enjoy:e=>`Enjoy ${e.input(0)}!`,decorate:e=>`Decorate ${e.input(0)} with ${e.input(1)}`,cream:e=>`Cream ${e.input(0)} and ${e.input(1)}${e.tool(0)?` with ${e.tool(0)}`:``}`,stack:e=>`Stack ${e.input(0)} on top of ${e.input(1)}`,"bake-in-microwave":e=>e.option(`power`)?`Bake ${e.input(0)} with ${e.optionText(`power`)} in the microwave oven for ${e.optionText(`duration`)}`:`Bake ${e.input(0)} for ${e.optionText(`duration`)} in the microwave oven`,place:e=>`Place ${e.input(0)} into ${to(e.tool(0),e.input(1))}`,split:e=>{let t=e.optionNumber(`parts`);if(t)return`Split ${e.input(0)} into ${t} parts`;let n=e.optionText(`unit-size`);return n?`Split ${e.input(0)} into pieces of ${n}`:`Split ${e.input(0)}`},"bake-in-oven":e=>`Bake ${e.input(0)} at ${e.optionText(`temperature`)}${e.option(`duration`)?` for ${e.optionText(`duration`)}`:``}`,"put-into-oven":e=>`Put ${e.input(0)} into the oven`,"take-out-of-oven":e=>`Take ${to(e.output(0),e.input(0))} out of the oven`,brush:e=>`Brush ${e.input(0)} with ${e.input(1)}`,sprinkle:e=>`Sprinkle ${e.input(1)} on ${e.input(0)}`,dust:e=>`Dust ${e.input(0)} with ${e.input(1)}${e.tool(0)?` using ${e.tool(0)}`:``}`,slice:e=>{let t=e.optionNumber(`parts`);return`Slice ${e.input(0)}${t?` into ${t} parts`:``}${e.tool(0)?` with ${e.tool(0)}`:``}`},grate:e=>`Grate ${e.input(0)}`,spread:e=>`Spread ${e.input(0)} onto ${e.input(1)}`,transfer:e=>`Transfer ${e.input(0)} onto ${to(e.tool(1),e.tool(0),e.input(1))}`,beat:e=>`Beat ${e.input(0)}`,"place-on-sheet":e=>`Place ${e.input(0)} on a sheet`,chill:e=>`Chill ${e.input(0)} for ${e.optionText(`duration`)}`,spoon:e=>`Spoon ${e.input(1)} on ${e.input(0)}`,cover:e=>`Cover ${e.input(1)} with ${e.input(0)}`,level:e=>`Level ${e.input(0)}`,"add-on-top":e=>`Add ${e.input(1)} on top of ${e.input(0)}`,press:e=>`Press ${e.input(1)} into ${e.input(0)}`,line:e=>{if(e.inputs().length>=2)return`Line ${e.input(0)} with ${e.input(1)}`;let t=to(e.tool(0),e.input(0)),n=e.tool(0)?e.input(0):e.tool(1);return n?`Line ${t} with ${n}`:`Line ${t}`},melt:e=>`Melt ${ao(e.inputName(0))}`,fold:e=>`Fold ${ao(e.inputName(1))} into ${ao(e.inputName(0))}`,boil:e=>`Boil ${e.input(0)}`,soak:e=>`Soak ${e.input(0)}${e.input(1)?` in ${e.input(1)}`:``}${e.option(`duration`)?` for ${e.optionText(`duration`)}`:``}`,whip:e=>`Whip ${e.input(0)}`,clean:e=>{let t=(e.task.tools||[]).map(t=>e.name(t.ref)).filter(Boolean);return t.length?`Wash up ${_a(t)}`:`Wash up`},serve:e=>{let t=_a(e.inputList());return t?`Serve ${t}`:`Serve`}};function ro(e,t){return t===1||!Number.isFinite(t)||/s$/.test(e)?e:/(sh|ch|x)$/.test(e)?`${e}es`:/[^aeiou]y$/.test(e)?`${e.slice(0,-1)}ies`:/(?:^|[^a-z])(half|loaf|leaf|knife|shelf)$/.test(e)?e.replace(/fe?$/,`ves`):`${e}s`}var io=/^(the|a|an|some|all|both|each|every|any|no|your|its|\d)/i;function ao(e){return!e||io.test(e)?e:`the ${e}`}var oo=/\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|sixteen|[2-9]|\d{2,}|both|each of)( of)?( the)?\s*$/i;function so(e){let t=_a(e.inputList());return t?`${e.title()} ${t}`:e.title()}function co(e,t,n,r={},i=null){let a=new eo(e,t,n,r,i);if(Array.isArray(e.instructions)&&e.instructions.length>0)return function(e,t){let n=``;return ga(t.map(t=>{if(!t)return``;let r=oo.test(n)?2:1,i=e=>ro(e,r),a=``;if(t.text!==void 0)a=String(t.text);else if(t.input!==void 0){let n=e.name(t.input);a=t.amount!==void 0&&t.amount!==null?`${t.amount} ${ro(n,Number(t.amount))}`:i(n)}else t.tool===void 0?t.output===void 0?t.option!==void 0&&(a=e.optionText(t.option)||String(t.option)):a=i(e.name(t.output)):a=i(e.name(t.tool));return n=a,a}).join(` `))}(a,e.instructions);if(e.operation===`join`&&Array.isArray(e.steps))return e.steps.map(e=>co(e,t,n,r)).filter(Boolean).map(e=>e.replace(/[.!]\s*$/,``)).join(`. `);let o=no[e.operation],s;try{s=o?o(a):so(a)}catch{s=so(a)}return ga(s)}function lo(e,t,n,{units:r,batch:i,prefs:a,measuring:o}={}){if(!e)return``;let s=co(e,t||{},n||{},a||{},o||null);return i&&i.of>1&&(s=`${s} (batch ${i.index} of ${i.of})`),s}var uo=[`last`,`first`];function fo(e,t,n){let r=e.dishes.find(e=>e.id===t);if(!r||!r.fresh)return e;let i=r.fresh,a=new Set(i.finals.map(e=>e.id));e.edges=e.edges.filter(e=>!(e.to===r.sinkId&&a.has(e.from)));let o=function(e,t){let n=new Set,r=new Map;for(let t of e.finals)r.has(t.step)||r.set(t.step,[]),r.get(t.step).push(t);for(let i of r.values()){let r=i.slice().sort((e,t)=>e.index-t.index);t===`last`&&r.reverse();let a=0;for(let t of r){if(a>=e.servings)break;n.add(t.id),a+=t.units}}return n}(i,n);for(let t of i.finals){let a=o.has(t.id);e.tasks[t.id]={...e.tasks[t.id],hold:a?t.taskHold:1/0},(a||n!==`first`||!i.afterServing)&&e.edges.push({from:t.id,to:r.sinkId,kind:`fs`,lag:0,ffLag:0,hold:null,unitStream:null}),a&&Number.isFinite(t.outputHold)&&e.edges.push({from:t.id,to:r.sinkId,kind:`maxlag`,lag:0,ffLag:0,hold:t.outputHold,unitStream:null})}return r.fresh={...i,choice:n,freshTasks:[...o]},e}function po(e,t){let n={...e,tasks:{...e.tasks},edges:e.edges.slice(),dishes:e.dishes.map(e=>({...e}))};for(let[e,r]of Object.entries(t))fo(n,e,r);return n}function mo(e){for(let t of e.dishes)t.fresh&&={...t.fresh,fixed:!0};return e}var ho=32;function go(e,t,n){let r=t?.ingredients?.find(t=>t.id===e);if(r)return r.name;for(let t of n)for(let n of t.outputs??[])if(n.id===e)return n.name??n.id;return e}var _o={"bake-in-oven":function(e,{recipe:t,tasks:n}){let r=function(e){let t=e.options?.temperature;return t&&t.number!=null?`${Math.round(Number(t.number))}`:null}(e),i=e.options?.temperature??null,a=e.options?.duration??null,o=e.inputs?.[0],s=o?go(o.ref,t,n):`food`,c=`${e.id}.oven`,l=`${e.id}.baking`,u=(e.outputs??[]).length>0?e.outputs:[{id:`${e.id}.baked`,name:`baked ${s}`,amount:null,unit:null,hold:null,volume:null,final:!1}],d=u[0];return[{id:`${e.id}.preheat`,operation:`preheat-oven`,options:i?{temperature:i}:{},inputs:[],tools:[],outputs:[{id:c,name:r?`oven at ${r} °C`:`hot oven`,amount:null,unit:null,hold:1200,volume:null,final:!1}],returnsTools:[],instructions:null,requires:[]},{id:`${e.id}.in`,operation:`put-into-oven`,options:{...a?{duration:a}:{},...i?{temperature:i}:{}},inputs:[...e.inputs??[],{ref:c,amount:null,text:null}],tools:(e.tools??[]).map(e=>({...e,reserved:!0})),outputs:[{id:l,name:`baking ${s}`,amount:d.amount??null,unit:d.unit??null,hold:null,volume:d.volume??null,final:!1}],returnsTools:[],instructions:e.instructions??null,requires:e.requires??[]},{id:`${e.id}.out`,operation:`take-out-of-oven`,options:i?{temperature:i}:{},inputs:[{ref:l,amount:null,text:null}],tools:e.tools??[],outputs:u,returnsTools:e.returnsTools??[],instructions:null,requires:e.requires??[]}]},split:function(e,{tasks:t}){let n=e.outputs?.[0];if(!n)return null;let r=null,i=e.options?.parts,a=e.options?.[`unit-size`];if(i&&i.number!=null)r=Number(i.number);else if(a&&a.number!=null){let n=pn({number:a.number,unit:a.unit||`g`}),i=e.inputs?.[0]?function(e,t){for(let n of t)for(let t of n.outputs??[])if(t.id===e)return{task:n,output:t};return null}(e.inputs[0].ref,t):null,o=i?.output?.amount!=null&&i.output.unit?pn({number:i.output.amount,unit:i.output.unit}):null;n&&n.number>0&&o&&(r=Math.floor(o.number/n.number+1e-9))}return r==null||n.amount===r?null:[{...e,outputs:[{...n,amount:r},...e.outputs.slice(1)]}]}};function es(e,t,n=null){let r=e.slice();for(let e=0;e<ho;e++){let e=!1,i=[];for(let a of r){let o=t?.[a.operation],s=o?.expand?_o[o.expand]:null,c=s?s(a,{recipe:n,tasks:r,catalogue:t}):null;c?(e=!0,i.push(...c)):i.push(a)}if(r=i,!e)return r}throw Error(`Task expansion did not reach a fixpoint after ${ho} rounds`)}function ts(e){let t=e?.unit;return!t||q(t)||cn(t)||un(t)||ln(t)?null:String(t).trim().toLowerCase()}function ns(e,t=1){let n=e.tasks??[],r=function(e){let t=new Map;for(let n of e)for(let e of n.outputs??[])t.set(e.id,n);let n=new Map,r=[],i=[],a=e=>{let o=n.get(e.id);if(o!==`done`){if(o===`active`){let t=i.slice(i.indexOf(e.id)).concat(e.id);throw Error(`Cycle in recipe tasks: ${t.join(` → `)}`)}n.set(e.id,`active`),i.push(e.id);for(let n of e.inputs??[]){let r=t.get(n.ref);r&&r!==e&&a(r)}i.pop(),n.set(e.id,`done`),r.push(e)}};for(let t of e)a(t);return r}(n),i=new Map,a=new Map,o=new Map;for(let e of n)for(let t of e.outputs??[])i.set(t.id,e),a.set(t.id,t);for(let e of n)for(let t of e.inputs??[])i.has(t.ref)&&(o.has(t.ref)||o.set(t.ref,[]),o.get(t.ref).push(e));let s=new Map;for(let e of r)for(let t of e.outputs??[]){if(t.amount!=null){s.set(t.id,Number(t.amount));continue}let n=ts(t),r=null;if(n)for(let t of e.inputs??[]){let e=a.get(t.ref);if(e&&ts(e)===n&&s.get(e.id)!=null){r=s.get(e.id);break}}s.set(t.id,r)}let c=e=>s.get(e)??1,l=[];for(let e of n)for(let t of e.outputs??[])(t.final||!o.has(t.id))&&l.push(t.id);let u=new Map;for(let e of l)u.set(e,(u.get(e)??0)+c(e)*t);let d={};for(let e of r.slice().reverse()){let n=e.outputs??[],r=n[0]??null,a=t;r&&(u.has(r.id)||u.set(r.id,c(r.id)*t),a=u.get(r.id)/c(r.id));let o=r?ts(r):null,s=o?Math.ceil(u.get(r.id)-1e-9):a,l=[];for(let t of e.inputs??[]){if(!i.get(t.ref)){l.push({ref:t.ref,amount:t.amount==null?null:Number(t.amount)*a});continue}let e=t.amount==null?c(t.ref)*a:Number(t.amount)*a;u.set(t.ref,(u.get(t.ref)??0)+e),l.push({ref:t.ref,amount:e})}d[e.id]={units:s,multiplier:a,unitStream:o,outputs:n.map(e=>({id:e.id,amount:c(e.id)*a,unit:e.unit??null})),inputs:l}}return{tasks:d,producers:Object.fromEntries([...i].map(([e,t])=>[e,t.id])),finalOutputs:l,order:r.map(e=>e.id)}}var rs=e=>Number.isFinite(Number(e))?Number(e):0;function is(e,t,n){let r=e.options?.[t];if(!r||r.number==null)return 0;let i=r.unit||n?.options?.[t]?.defaultUnit||`seconds`;try{return mn({number:r.number,unit:i})}catch{return 0}}function as(e,t=`temperature`,n){let r=e.options?.[t];return!r||r.number==null?null:hn({number:r.number,unit:r.unit||n?.options?.[t]?.defaultUnit||`celsius`})}function os(e,t,n){let r=e?.time??{},i=r.model??`fixed`,a=rs(r.active),o=rs(r.perUnit),s=Math.max(0,rs(n)),c=a;i===`per-unit`?c=a+o*s:i===`sub-linear`&&(c=a+o*Math.sqrt(s)),r.activeFrom===`duration`&&(c+=is(t,`duration`,e));let l=rs(r.passive),u=r.passiveFrom??null;if(u===`duration`)l+=is(t,`duration`,e);else if(u===`formula:heat`||u===`formula:preheat`){let n=as(t,`temperature`,e);n!=null&&(l+=Math.max(0,u===`formula:heat`?(n-10)*5:(n-20)*8))}return{active:c,passive:l,perUnit:o,timeModel:i}}function ss(e,t,n){if(e.operation===`join`&&Array.isArray(e.steps)&&e.steps.length>0){let r=e.steps.map(e=>os(t(e),e,n));return{active:r.reduce((e,t)=>e+t.active,0),passive:r.reduce((e,t)=>e+t.passive,0),perUnit:r.reduce((e,t)=>e+(t.timeModel===`per-unit`?t.perUnit:0),0),timeModel:r.some(e=>e.timeModel===`per-unit`)?`per-unit`:`fixed`}}return os(t(e),e,n)}var cs=typeof lo==`function`?lo:null;function ls(e,t,n,r){if(e.operation===`join`&&Array.isArray(e.steps)&&e.steps.length>0)return e.steps.map(e=>ls(e,t,n,r)).join(`. `);let i=n?.[e.operation]?.title??e.operation,a=(e.inputs??[]).map(e=>function(e,t,n){let r=t?.ingredients?.find(t=>t.id===e);if(r)return r.name;let i=t?.tools?.find(t=>t.id===e);if(i)return i.name??i.id;for(let t of n)for(let n of t.outputs??[])if(n.id===e)return n.name??n.id;return e}(e.ref,t,r));return a.length>0?`${i}: ${a.join(`, `)}`:i}function us(e,t,n,r=t?.tasks??[],i={}){if(cs)try{let a=cs(e,{...t,tasks:r},n,i);if(typeof a==`string`&&a.trim())return a}catch{}return ls(e,t,n,r)}var ds=Object.freeze({fridge:3600,freezer:600}),fs=`mise-en-place`;function ps(e,t={}){let n=e?.properties??{},r=String(n.storage?.value??n.storage?.text??`pantry`).trim().toLowerCase();if(r!==`fridge`&&r!==`freezer`)return{storage:r||`pantry`,hold:1/0};let i=t?.storageHoldSeconds?.[r]??ds[r],a=n[`out-of-storage`];if(a&&Number.isFinite(Number(a.number)))try{i=mn({number:Number(a.number),unit:a.unit||`minutes`})}catch{}return{storage:r,hold:i}}function ms(e){let t=[...new Set(e)];return t.length<=1?t.join(``):`${t.slice(0,-1).join(`, `)} and ${t[t.length-1]}`}function hs(e){return new Set(e).size===1?`it`:`them`}function gs(e){return e===`spice-rack`||e===`counter`||/shelf$/.test(e)?`on`:`in`}function _s(e,t){return e<t?e:Math.min(e,Math.max(t,e/2))}var ec=[`cupboard`,`pantry`,`spice-rack`,`counter`,`fruit-bowl`,`bread-box`,`bar`,`cellar`],tc={cupboard:`the cupboards`,pantry:`the pantry`,"spice-rack":`the spice rack`,counter:`the counter`,"fruit-bowl":`the fruit bowl`,"bread-box":`the bread box`,bar:`the drinks cabinet`,cellar:`the cellar`};function nc(e){let t=ec.indexOf(e);return t<0?ec.length:t}var rc={fridge:`the fridge`,freezer:`the freezer`};function ic(e){return rc[e]??tc[e]??`the ${e.replace(/-/g,` `)}`}var ac={drawer:`the utensil drawer`,cupboard:`the cupboards`,bakeware:`the bakeware cupboard`,pots:`the pot cupboard`,glassware:`the glass cabinet`,"knife-block":`the knife block`,appliances:`the appliance shelf`,linen:`the towel drawer`,"wrap-drawer":`the foil and film drawer`,"bar-drawer":`the bar drawer`};function oc(e){return ac[e]??`the ${e.replace(/-/g,` `)}`}function sc(e,t){let n=e.replace(/-/g,` `);return t<=1?n:/fe$/.test(n)?n.replace(/fe$/,`ves`):/(s|sh|ch|x)$/.test(n)?`${n}es`:`${n}s`}var cc=[[/cream of tartar/,.6],[/baking powder/,.8],[/bicarb|baking soda|sodium bicarbonate/,.92],[/cocoa/,.42],[/instant coffee|coffee granules/,.35],[/vanilla extract|vanilla essence/,.88],[/xanthan/,.6],[/yeast/,.6],[/icing sugar|powdered sugar|confectioners/,.56],[/brown sugar/,.9],[/pearl sugar/,.6],[/sugar/,.85],[/flour|starch/,.53],[/salt/,1.2],[/cinnamon|cardamom|coriander|nutmeg|ginger|cumin|paprika|pepper|spice/,.5],[/honey|syrup|treacle|molasses/,1.4],[/chocolate spread|nut butter|peanut butter/,1.1],[/oil/,.92],[/butter|margarine/,.91],[/vinegar/,1.01],[/yoghurt|yogurt|quark|sour cream|crème fraîche|creme fraiche/,1.04],[/mascarpone|cream cheese/,1],[/cream/,1],[/milk|buttermilk/,1.03],[/juice/,1.04],[/vermouth|liqueur|campari|aperol/,1.03],[/bitters/,.95],[/rum|gin|vodka|whisky|whiskey|brandy|cognac|tequila/,.94],[/wine|glogg|glögg|mulled/,1],[/coffee|espresso|tea|stock|broth|water/,1]];function lc(e){let t=e?.properties?.density,n=Number(t?.number??t?.value);if(Number.isFinite(n)&&n>0)return n;let r=`${e?.name??``} ${e?.id??``}`.toLowerCase().replace(/-/g,` `);for(let[e,t]of cc)if(e.test(r))return t;return null}function uc(e,t,n,r={}){let i=r.units??`grams`,a=new Map,o=new Map((n?.tools??[]).map(e=>[e.type,e])),s=t=>e?.tools?.find(e=>e.id===t)?.type??t,c=(t,n)=>e?.tools?.find(e=>e.id===n)?.name??o.get(t)?.name??t.replace(/-/g,` `),l=t=>e?.ingredients?.find(e=>e.id===t)??null,u=n=>{let r=l(n);if(r)return r.name||r.id;for(let e of t)for(let t of e.outputs??[])if(t.id===n)return t.name||t.id;let i=e?.tools?.find(e=>e.id===n);return i?i.name||i.id:n},d=e=>{let n=new Set((e.outputs??[]).map(e=>e.id));return t.find(t=>t!==e&&(t.inputs??[]).some(e=>n.has(e.ref)))??null},f=e=>{let n=new Set((e.inputs??[]).map(e=>e.ref));return t.filter(t=>t!==e&&(t.outputs??[]).some(e=>n.has(e.id)))},p=e=>{if(!e)return null;let t=new Set(f(e).filter(e=>e.operation!==`measure`).flatMap(e=>(e.tools??[]).filter(e=>e.reserved).map(e=>s(e.ref)))),n=(e.tools??[]).find(e=>e.reserved&&!t.has(s(e.ref))&&!o.get(s(e.ref))?.measures&&o.has(s(e.ref)));return n?{type:s(n.ref),ref:n.ref}:null},m=e=>{let t=e?.capacity?pn(e.capacity):null;return t&&t.unit===`ml`?t.number:null},h=(e,t,n)=>{let r=[...o.values()].filter(t=>t.measures&&t.measures.kind===e&&(t.count??1)>0);if(!r.length)return null;let i=n?r.find(e=>(e.measures.units??[]).includes(n)):null;if(i)return i;let a=e=>Math.max(0,(e.measures.min??0)-t,t-(e.measures.max??1/0));return r.sort((e,t)=>a(e)-a(t)||(e.measures.max??1/0)-(t.measures.max??1/0)||(e.type<t.type?-1:1))[0]},g=[];for(let e of t){if(e.operation!==`measure`)continue;let t=e.options?.amount??null,n=l(e.inputs?.[0]?.ref),r=t&&Number.isFinite(Number(t.number))&&t.unit?pn({number:Number(t.number),unit:t.unit}):null,a=t?.unit?dn(t.unit):null,c=!r&&!!t&&ln(t.unit??`pieces`),f=r?r.unit===`g`?`mass`:`volume`:null,p=r?r.number:null,_=t,v=f===`volume`?p:null,y=lc(n);f===`volume`&&i===`grams`&&y&&h(`mass`,p*y,null)&&(f=`mass`,p*=y,_={number:dc(p),unit:`g`}),f===`mass`&&v===null&&(v=p/(y??1));let b=(e.tools??[]).map(e=>({ref:e.ref,type:s(e.ref),reserved:!!e.reserved})),x=b.filter(e=>o.get(e.type)?.measures),S=f?h(f,p,_===t?a:null):null,C=[],w=[],T=null;S?(T={type:S.type,ref:x.find(e=>e.type===S.type)?.ref??null},x.some(e=>e.type===S.type)||C.push({type:S.type,qty:1,mode:`active`,soil:S.measures.soil??`rinse`}),w=x.filter(e=>e.type!==S.type).map(e=>e.type)):x.length&&(T=x[0]);let E=b.find(e=>e.reserved&&!o.get(e.type)?.measures)??null,D=!E&&(e.inputs??[])[1]?e.inputs[1].ref:null,O=T?o.get(T.type):null,k=!!O?.measures?.holds&&(m(O)??1/0)>=(v??0),A=!E&&!D&&!k&&(f===`mass`||f===`volume`);k&&!E&&!D&&C[0]?.type===T.type&&(C[0].mode=`reserved`),g.push({task:e,shown:_,count:c,kind:f,ml:v,what:u(e.inputs?.[0]?.ref),instrument:T,instr:O,listedContainer:E,inputContainer:D,instrumentHolds:k,needsContainer:A,consumer:d(e),add:C,drop:w,after:null,with:[]})}let _=[...o.values()].filter(e=>e.forMeasured&&(e.count??1)>0&&m(e)!=null).sort((e,t)=>m(e)-m(t)||(e.type<t.type?-1:1)),v=e=>_.find(t=>m(t)>=e-1e-9)??null,y=new Map;for(let e of g.filter(e=>e.needsContainer)){let t=e.consumer?.id??e.task.id;y.has(t)||y.set(t,[]),y.get(t).push(e)}let b=e=>e.forEach((t,n)=>{n!==0&&(t.after=e[n-1].task.id,t.with=e.slice(0,n).map(e=>e.what))});for(let e of y.values()){let t=p(e[0].consumer);if(t){let n=c(t.type,t.ref),r=e[0].consumer.outputs?.[0]?u(e[0].consumer.outputs[0].id):null;for(let i of e)i.container={type:t.type,name:n,forWhat:r,article:`the`},i.add.push({type:t.type,qty:1,mode:`reserved`,soil:`none`,shared:`measured-for:${i.consumer.id}`});b(e);continue}let n=e.length>1?v(e.reduce((e,t)=>e+t.ml,0)):null;for(let t of e){let e=n??v(t.ml);e&&(t.container={type:e.type,name:e.name??e.type.replace(/-/g,` `),article:`a`},t.add.push({type:e.type,qty:1,mode:`reserved`,soil:`rinse`,...n?{shared:`measured-for:${t.consumer?.id}`}:{}}))}n&&b(e)}for(let e of g){let t=e.listedContainer?{name:c(e.listedContainer.type,e.listedContainer.ref),article:`the`}:e.inputContainer?{name:u(e.inputContainer),article:`the`}:e.container?{name:e.container.name,article:e.container.article,forWhat:e.container.forWhat??null,with:e.with}:null,n=e.instrument?{name:c(e.instrument.type,e.instrument.ref),kind:e.instr?.measures?.kind??null,holds:e.instrumentHolds}:null;a.set(e.task.id,{add:e.add,drop:e.drop,after:e.after,context:{amount:e.shown,count:e.count,what:e.what,instrument:n,into:t}})}return a}function dc(e){return e<10?Math.round(e*10)/10:e<100?Math.round(e):Math.round(e/5)*5}var fc=new Set([`oven`,`microwave`]),pc=10,mc={hotHoldSeconds:600,coldHoldSeconds:1200},hc=3e5;function gc(e,t){let n={model:`fixed`,active:0,perUnit:0,passive:0,passiveFrom:null,...t?.time??{}},r=n.model===`per-unit`;return{name:e,title:e,minInputs:0,maxInputs:null,minOutputs:0,maxOutputs:null,requiresTools:!1,options:{},attention:n.passive>0||n.passiveFrom!=null?`unattended`:`attended`,checkInterval:null,checkDuration:null,divisible:r?`units`:`none`,minChunk:180,maxPeople:1,speedup:1,preemptible:r?`units`:`never`,resumeCost:0,completion:{urgency:`relaxed`,early:0,late:0,duration:30},soil:`rinse`,station:`counter`,tedium:1,requires:[],expand:null,...t??{},time:n}}function _c(e){return[...new Set(e)]}function el(e,t,n){let r=`${n.code}|${n.dish??``}|${n.task??``}|${n.message}`;t.has(r)||(t.add(r),e.diagnostics.push(n))}function tl(e,t,n){let r=[],i=0;for(let a=0;a<n;a++){let a=n===1?e:Math.min(t,e-i);r.push({start:i,end:i+a,units:a}),i+=a}return r}function nl(e,t){let n=[],r=e.instances.length>1&&t.instances.length>1&&e.units===t.units;for(let i of e.instances)for(let e of t.instances)(!r||i.range.start<e.range.end&&e.range.start<i.range.end)&&n.push([i,e]);return n}function rl(e,t,n,r,i){let a=e.range.units,o=0,s=a;if(n>0&&r>0){let i=Math.max(e.range.start,t.range.start/r*n),c=Math.min(e.range.end,t.range.end/r*n);c>i&&(o=Math.max(0,Math.min(a-1,Math.floor(i-e.range.start+1e-9))),s=Math.max(o+1,Math.min(a,Math.ceil(c-e.range.start-1e-9))))}let c=e.instance.perUnit||0;return{from:e.instance.id,to:t.instance.id,kind:`stream`,lag:c*(o+1)+pc,ffLag:(t.instance.perUnit||0)-c*(a-s),hold:null,unitStream:i,units:{from:o,to:s,of:a},handoff:pc}}function il(e){return e.batchedFrom?il(e.batchedFrom):e.carrier?e.carrier.type.split(`-`).pop():`batch`}function al(e,t,n,r,i,a,o){let s=e.recipe;if(!s)throw Error(`Dish '${e.id}' has no recipe model`);let c=e.id??s.id,l=e.scale??1,u=es(s.tasks??[],n,s),d=ns({...s,tasks:u},l),f=e=>{let t=n?.[e.operation];return!t&&e.operation!==`join`&&el(a,o,{code:`UNKNOWN_OPERATION`,message:`Operation '${e.operation}' is not in the catalogue; using defaults`,dish:c,task:e.id}),gc(e.operation,t)},p=r.stations?.find(e=>e.type===`counter`)??null,m={units:i.units??`grams`},h=uc(s,u,r,m),g=new Map;for(let e of u){let t=e.operation===`join`?ol(e,f):f(e),n=d.tasks[e.id],i=n.units,l=n.unitStream,u=ss(e,f,i),p=[],m=[];for(let n of e.tools??[]){let i=s.tools?.find(e=>e.id===n.ref)??null,l=i?.type??n.ref;if(r.appliances?.some(e=>e.type===l)){m.push(l);continue}let u=r.tools?.some(e=>e.type===l);u||el(a,o,{code:`TOOL_NOT_IN_INVENTORY`,message:`Tool type '${l}' is not in the inventory; assuming one instance`,dish:c,task:e.id}),p.push({type:l,qty:n.qty??1,mode:n.reserved?`reserved`:`active`,soil:n.soil??t.soil??`rinse`,capacity:nr(r,l)??i?.capacity??null,count:u?tr(r,l):1})}let _=new Set(h.get(e.id)?.drop??[]);if(_.size)for(let e=p.length-1;e>=0;e--)_.has(p[e].type)&&p.splice(e,1);for(let t of h.get(e.id)?.add??[])p.push({...t,capacity:nr(r,t.type),count:tr(r,t.type)});let v=fc.has(t.station)?t.station:m[0]??null,y=null;if(v){let n=r.appliances?.find(e=>e.type===v)??null;n||el(a,o,{code:`TOOL_NOT_IN_INVENTORY`,message:`Appliance '${v}' is not in the inventory; assuming one slot`,dish:c,task:e.id});let i=n?.modes===!1?null:as(e,`temperature`,t);y={type:v,slots:n?.slots??1,mode:i==null?null:`${Math.round(i)}c`}}let b=l?p.filter(e=>e.capacity&&String(e.capacity.unit).toLowerCase()===l&&e.capacity.number>0).map(e=>({type:e.type,cap:e.capacity.number,carriers:e.count})).sort((e,t)=>e.cap-t.cap)[0]??null:null,x=_c((e.returnsTools??[]).map(e=>s.tools?.find(t=>t.id===e.ref)?.type??e.ref)),S=(e.outputs??[]).map(e=>e.hold).filter(e=>e!=null&&Number.isFinite(e)),C=S.length>0?Math.min(...S):1/0;g.set(e.id,{task:e,op:t,units:i,unitStream:l,timing:u,tools:p,appliance:y,ownCarrier:b,carrier:null,applianceBatched:!1,returnsTools:x,hold:C,instances:[],outputs:n.outputs})}let _=new Map;for(let e of u)for(let t of e.outputs??[])_.set(t.id,{task:e,output:t});let v=(e,t,n)=>e.timing.timeModel===`per-unit`&&t.timing.timeModel===`per-unit`&&t.unitStream!=null&&ts(n)===t.unitStream,y=e=>{let t=g.get(e);if(t.carrier!==null||t.carrierResolved)return t.carrier;t.carrierResolved=!0;let n=t.ownCarrier;if(!n)for(let e of t.task.inputs??[]){let r=_.get(e.ref);if(!r||r.task===t.task)continue;let i=g.get(r.task.id);if(!v(i,t,r.output))continue;let a=y(r.task.id);if(a&&!t.returnsTools.includes(a.type)){n=a;break}}return t.carrier=n??null,t.carrier};for(let e of u)y(e.id);for(let e of u){let t=g.get(e.id),{unitStream:n,appliance:r,carrier:i}=t,s=1/0;r?i?(s=i.cap,t.applianceBatched=!0):n&&el(a,o,{code:`NO_CAPACITY`,message:`Task '${e.id}' uses the ${r.type} on stream '${n}' without a carrier capacity; cannot derive rounds`,dish:c,task:e.id}):i&&(s=i.cap),t.cap=s}let b=new Map;for(let e of u)for(let t of e.inputs??[]){let n=_.get(t.ref);if(!n||n.task===e)continue;let r=g.get(n.task.id),i=g.get(e.id);v(r,i,n.output)&&(b.has(n.task.id)||b.set(n.task.id,[]),b.get(n.task.id).push(i))}for(let e=!0;e;){e=!1;for(let t of u){let n=g.get(t.id);if(Number.isFinite(n.cap)||n.op.divisible!==`units`||n.tools.length||n.returnsTools.length||n.appliance)continue;let r=(b.get(t.id)??[]).filter(e=>Number.isFinite(e.cap)&&e.cap<e.units&&e.units===n.units&&!e.applianceBatched);if(!r.length)continue;let i=r.sort((e,t)=>e.cap-t.cap)[0];n.cap=i.cap,n.batchedFrom=i,e=!0}}for(let e of u){let t=g.get(e.id),{op:r,units:i,unitStream:o,timing:l,tools:p,appliance:_,returnsTools:v,hold:y,cap:b}=t,x=Number.isFinite(b)&&b<i?Math.ceil(i/b):1,S=tl(i,b,x),C=d.tasks[e.id],w=us(e,s,n,u,{prefs:m,measuring:h.get(e.id)?.context??null}),T=il(t),E=e.operation===`take-out-of-oven`?e.outputs?.[0]?.name:e.inputs?.[0]?go(e.inputs[0].ref,s,u):null,D=E&&(e.operation===`take-out-of-oven`||(e=>s.ingredients?.some(t=>t.id===e)||u.some(t=>(t.outputs??[]).some(t=>t.id===e&&t.name)))(e.inputs[0].ref))&&!/^baking |^oven at |^hot oven$/.test(E)?`${r.title}: ${E}`:r.title;for(let n=0;n<x;n++){let s=S[n],u=s.units,d=x>1?ss(e,f,u):l,m=x>1?`${c}:${e.id}#b${n+1}`:`${c}:${e.id}`,h=x>1?{index:n+1,of:x}:null,g=i>0?u/i:1,b={id:m,dishId:c,recipeTaskId:e.id,operation:e.operation,title:D,instructions:h?`${w} (${T} ${h.index} of ${h.of})`:w,units:u,unitStream:o,batch:h,active:d.active,passive:d.passive,timeModel:d.timeModel,perUnit:d.perUnit,attention:r.attention,checkInterval:r.checkInterval??null,checkDuration:r.checkDuration??null,divisible:r.divisible,minChunk:r.minChunk,maxPeople:r.maxPeople,speedup:r.speedup,preemptible:r.preemptible,resumeCost:r.resumeCost,completion:d.passive>0?{...r.completion}:null,context:{dish:c,station:r.station??`counter`,tool:p[0]?.type??null},tedium:r.tedium??1,requires:_c([...r.requires??[],...e.requires??[]]),tools:p.map(({type:e,qty:t,mode:n,soil:r,shared:i})=>({type:e,qty:t,mode:n,soil:r,...i?{shared:`${c}:${i}`}:{}})),appliance:_?t.applianceBatched?{..._,slots:1,of:_.slots}:{..._}:null,returnsTools:v,hold:y,outputs:C.outputs.map(e=>({id:e.id,amount:e.amount==null?null:e.amount*g,unit:e.unit})),inputs:C.inputs.map(e=>({ref:e.ref,amount:e.amount==null?null:e.amount*g})),kind:`work`,serveWindow:null};a.tasks[m]=b,t.instances.push({instance:b,range:s})}}let x=new Set,S=e=>{let t=`${e.from}|${e.to}|${e.kind}`;x.has(t)||(x.add(t),a.edges.push(e))};for(let[e,t]of h){let n=g.get(t.after)?.instances,r=g.get(e)?.instances;t.after&&n?.length&&r?.length&&S({from:n[n.length-1].instance.id,to:r[0].instance.id,kind:`fs`,lag:0,ffLag:0,hold:null,unitStream:null})}for(let e of u){let t=g.get(e.id);for(let n of e.inputs??[]){let r=_.get(n.ref);if(!r||r.task===e)continue;let i=g.get(r.task.id),a=v(i,t,r.output);for(let[e,n]of nl(i,t)){S(a?rl(e,n,i.units,t.units,t.unitStream):{from:e.instance.id,to:n.instance.id,kind:`fs`,lag:0,ffLag:0,hold:null,unitStream:null});let o=r.task.operation===`preheat-oven`&&n.instance.batch&&n.instance.batch.index>1;r.output.hold!=null&&Number.isFinite(r.output.hold)&&!o&&S({from:e.instance.id,to:n.instance.id,kind:`maxlag`,lag:0,ffLag:0,hold:r.output.hold,unitStream:null})}}}for(let e of u){let t=g.get(e.id);if(!t.applianceBatched||!(t.timing.passive>0))continue;let n=t.instances.map(e=>e.instance),r=Math.max(1,t.appliance.slots||1);for(let e=0;e+r<n.length;e++){let t=n[e],i=a.edges.filter(e=>e.from===t.id&&e.kind===`fs`).map(e=>a.tasks[e.to]).find(e=>e&&e.appliance&&e.appliance.type===t.appliance.type),o=(t.active||0)+(t.passive||0)+(i&&i.active||0);a.sequences.push({from:t.id,to:n[e+r].id,lag:o,resource:t.appliance.type})}}let C=function(e,t){let n={...mc,...t??{}},r=e?.temperature??`ambient`;return e?.hold!=null&&Number.isFinite(e.hold)?e.hold:r===`hot`?n.hotHoldSeconds:r===`cold`?n.coldHoldSeconds:1/0}(s.serving,i),w=`${c}:sink`,T=e.earlyTolerance??0,E=e.lateTolerance??hc,D=e.serveTime??null,O={id:w,dishId:c,recipeTaskId:null,operation:`serve`,title:`Serve ${s.title??c}`,instructions:`Serve ${s.title??c}`,units:l,unitStream:null,batch:null,active:0,passive:0,timeModel:`fixed`,perUnit:0,attention:`attended`,checkInterval:null,checkDuration:null,divisible:`none`,minChunk:0,maxPeople:1,speedup:1,preemptible:`never`,resumeCost:0,completion:null,context:{dish:c,station:`counter`,tool:null},tedium:0,requires:[],tools:[],appliance:null,returnsTools:[],hold:C,outputs:[],inputs:[],kind:`sink`,serveWindow:D==null?null:{earliest:D-T,target:D,latest:D+E}};a.tasks[w]=O;for(let e of d.finalOutputs){let t=_.get(e),n=g.get(t.task.id),r=t.output.hold!=null&&Number.isFinite(t.output.hold)?Math.min(t.output.hold,C):C;O.inputs.push({ref:e,amount:n.outputs.find(t=>t.id===e)?.amount??null});for(let{instance:e}of n.instances)S({from:e.id,to:w,kind:`fs`,lag:0,ffLag:0,hold:null,unitStream:null}),Number.isFinite(r)&&S({from:e.id,to:w,kind:`maxlag`,lag:0,ffLag:0,hold:r,unitStream:null})}let k=[];for(let e of d.finalOutputs){let t=_.get(e),n=g.get(t.task.id),r=t.output.hold!=null&&Number.isFinite(t.output.hold)?Math.min(t.output.hold,C):C;for(let{instance:e}of n.instances)k.some(t=>t.id===e.id)||k.push({id:e.id,step:t.task.id,index:e.batch?e.batch.index:0,units:e.units||1,outputHold:r,taskHold:e.hold})}let A=Number.isFinite(e.freshServings)&&e.freshServings>=0?e.freshServings:null,j=new Map;for(let e of k)j.set(e.step,(j.get(e.step)||0)+e.units);let M=A!==null&&Number.isFinite(C)&&k.some(e=>e.index>0)&&A<Math.max(...j.values())?{servings:A,afterServing:!!e.finishAfterServing,finals:k,choice:`last`}:null;a.dishes.push({id:c,recipeId:e.recipeId??s.id,title:s.title??c,serveTime:D,earlyTolerance:T,lateTolerance:E,temperature:s.serving?.temperature??`ambient`,hold:C,sinkId:w,...M?{fresh:M}:{}}),M&&fo(a,c,`last`);let ee=new Map;for(let e of a.edges)e.kind!==`maxlag`&&(ee.has(e.from)||ee.set(e.from,[]),ee.get(e.from).push(e.to));let N=(e,t)=>{let n=[e],r=new Set(n);for(;n.length>0;){let i=n.shift(),o=a.tasks[i];if(o&&o.returnsTools.includes(t))return i;if(o&&o.kind===`sink`)return`served`;let s=o&&o.recipeTaskId?g.get(o.recipeTaskId):null;if(s&&s.carrier&&s.carrier.type!==t&&i!==e)return null;for(let e of ee.get(i)??[])r.has(e)||(r.add(e),n.push(e))}return null};for(let e of a.edges){if(e.kind!==`stream`||a.tasks[e.from].dishId!==c)continue;let t=g.get(a.tasks[e.from].recipeTaskId),n=t.carrier;if(n){let r=N(e.to,n.type);r===`served`?r=null:r||el(a,o,{code:`CARRIER_NEVER_RETURNED`,message:`Carrier '${n.type}' holding '${e.unitStream}' units from '${t.task.id}' is never returned by a downstream task`,dish:c,task:t.task.id}),a.buffers.push({from:e.from,to:e.to,carrier:n.type,capPerCarrier:n.cap,carriers:n.carriers,capacity:n.cap*n.carriers,releaseTask:r,station:null})}else{let n=p?.area??null,r=p?.count??1;n??el(a,o,{code:`NO_CAPACITY`,message:`No carrier and no counter area for '${e.unitStream}' units between '${e.from}' and '${e.to}'`,dish:c,task:t.task.id}),a.buffers.push({from:e.from,to:e.to,carrier:null,capPerCarrier:n??1/0,carriers:r,capacity:n==null?1/0:n*r,releaseTask:null,station:`counter`})}}}function ol(e,t){let n=(e.steps??[]).map(e=>t(e)),r=n[n.length-1]??gc(`join`,null),i=n.some(e=>e.time.model===`per-unit`),a=n.some(e=>e.time.passive>0||e.time.passiveFrom!=null);return{...r,name:`join`,title:n.map(e=>e.title).join(` + `)||`Join`,attention:n.find(e=>e.attention!==`attended`)?.attention??(a?`unattended`:`attended`),divisible:i?`units`:`none`,preemptible:i?`units`:r.preemptible,requires:_c(n.flatMap(e=>e.requires??[])),tedium:Math.max(1,...n.map(e=>e.tedium??1)),station:r.station,expand:null}}function sl(e,t){let n=e.inventory??_n(),r=e.policy??{},i={tasks:{},order:[],edges:[],buffers:[],dishes:[],diagnostics:[],sequences:[]},a=new Set,o=new Set;for(let s of e.dishes??[]){let c=s.id??s.recipe?.id;if(o.has(c))throw Error(`Duplicate dish id '${c}' in session`);o.add(c),al({...s,id:c},e,t,n,r,i,a)}return function(e,t,n,r){let i=(t.dishes??[]).map(e=>({id:e.id??e.recipe?.id,recipe:e.recipe,title:e.recipe?.title??e.id})),a=new Map;for(let t of e.edges)a.has(t.from)||a.set(t.from,[]),a.get(t.from).push(t);let o=new Map(e.edges.map(e=>[`${e.from}|${e.to}|${e.kind}`,e])),s=t=>{let n={lag:0,ffLag:0,hold:null,unitStream:null,...t},r=`${n.from}|${n.to}|${n.kind}`,i=o.get(r);i?n.kind===`maxlag`&&(i.hold=Math.min(i.hold??1/0,n.hold)):(o.set(r,n),e.edges.push(n))},c=e=>(a.get(e)??[]).filter(e=>e.kind===`fs`||e.kind===`stream`).map(e=>e.to),l=[];for(let t of i){let r=new Map((t.recipe?.ingredients??[]).map(e=>[e.id,e]));for(let i of Object.values(e.tasks))if(i.dishId===t.id&&i.kind===`work`)for(let e of i.inputs??[]){let a=r.get(e.ref);a&&l.push({dish:t,ingredient:a,info:ps(a,n),task:i})}}for(let e of l)if(Number.isFinite(e.info.hold)&&e.task.operation===`measure`){e.task.hold=Math.min(e.task.hold??1/0,e.info.hold);for(let t of c(e.task.id))s({from:e.task.id,to:t,kind:`maxlag`,hold:e.info.hold})}if(!n?.miseEnPlace)return;let u=function(e,t){let n=new Map,r=e=>e?.serveWindow?.target??e?.serveWindow?.latest,i=Object.values(e.tasks).map(r).filter(Number.isFinite),a=i.length?Math.min(...i):0,o=i=>{if(n.has(i))return n.get(i);n.set(i,0);let s=e.tasks[i],c=(s?.active??0)+(s?.passive??0),l=Number.isFinite(r(s))?(r(s)-a)/1e3:1/0;for(let e of t.get(i)??[])e.kind!==`maxlag`&&(l=Math.min(l,o(e.to)));let u=(Number.isFinite(l)?l:0)-c;return n.set(i,u),u};return o}(e,a),d=n?.gatherLeadSeconds??900,f=({id:t,operation:n=`gather`,units:i,title:a,text:o,hold:s,station:c,releaseLead:l=null,extra:u={}})=>{let d=r(n),f=d.time??{active:30,perUnit:8},p=(f.active??30)+(f.perUnit??8)*i;return e.tasks[t]={id:t,dishId:null,recipeTaskId:t,operation:n,title:a,instructions:o,units:i,unitStream:null,batch:null,active:p,passive:0,timeModel:`fixed`,perUnit:0,attention:`attended`,checkInterval:null,checkDuration:null,divisible:`none`,minChunk:d.minChunk??180,maxPeople:1,speedup:1,preemptible:d.preemptible??`anywhere`,resumeCost:d.resumeCost??10,completion:null,context:{dish:fs,station:c??d.station??`counter`,tool:null},tedium:d.tedium??.8,requires:[],tools:[],appliance:null,returnsTools:[],hold:s,releaseLead:l,outputs:[],inputs:[],kind:`work`,serveWindow:null,...u},e.tasks[t]},p=e=>e.task.operation===`measure`?c(e.task.id):[e.task.id],m=(e,t)=>{for(let n of p(t))s({from:e.id,to:n,kind:`maxlag`,hold:t.info.hold})},h=l.filter(e=>!Number.isFinite(e.info.hold)&&e.info.storage!==`counter`),g=(t.participants??[]).length,_=n?.gatherSplit===`place`||n?.gatherSplit!==`single`&&g>1,v=[...new Set(h.map(e=>e.info.storage))].sort((e,t)=>nc(e)-nc(t)),y=new Set,b=[];if(_)for(let e of v){let t=h.filter(t=>t.info.storage===e),n=[...new Set(t.map(e=>e.ingredient.name||e.ingredient.id))],r=ic(e),i=f({id:`mise:gather-${e}`,units:n.length,title:`Gather from ${r}`,text:`Gather the ${ms(n)} from ${r} and set ${hs(n)} out on the counter.`,hold:1/0,extra:{gather:!0,storage:e,access:[{place:e,name:r,items:n.length}]}});for(let e of t)s({from:i.id,to:e.task.id,kind:`fs`});b.push({g:i,place:e,uses:t,suffix:e})}else if(h.length){let t=Object.values(e.tasks).filter(e=>e.kind===`work`&&!e.gather).map(e=>u(e.id)),n=t.length?Math.min(...t):0,r=l.filter(e=>Number.isFinite(e.info.hold)&&e.info.hold>=d),i=e=>Math.max(...p(e).map(u));for(let e of r)i(e)-n<=e.info.hold/2&&y.add(e);let a=new Set([...y].map(e=>e.ingredient.id));for(let e of r)!y.has(e)&&a.has(e.ingredient.id)&&i(e)-n<=Math.max(d,e.info.hold-d)&&y.add(e);let o=[...v,...[`fridge`,`freezer`].filter(e=>[...y].some(t=>t.info.storage===e))],c=o.map(e=>({place:e,list:[...new Set([...h,...y].filter(t=>t.info.storage===e).map(e=>e.ingredient.name||e.ingredient.id))]})),g=c.length===1?`Gather the ${ms(c[0].list)} from ${ic(c[0].place)} and set ${hs(c[0].list)} out on the counter.`:`Gather in one walk and set out on the counter: ${c.map(e=>`${ms(e.list)} from ${ic(e.place)}`).join(`; `)}.`,_=f({id:`mise:gather-shelf`,units:c.reduce((e,t)=>e+t.list.length,0),title:`Gather the ingredients`,text:g,hold:1/0,extra:{gather:!0,storage:null,stops:o,access:c.map(e=>({place:e.place,name:ic(e.place),items:e.list.length}))}});for(let e of[...h,...y])s({from:_.id,to:e.task.id,kind:`fs`});for(let e of y)m(_,e);for(let e of o)b.push({g:_,place:e,uses:[...h,...y].filter(t=>t.info.storage===e),suffix:`shelf:${e}`})}for(let e of[`fridge`,`freezer`]){let t=l.filter(t=>t.info.storage===e&&!y.has(t)).sort((e,t)=>u(e.task.id)-u(t.task.id)||e.task.id.localeCompare(t.task.id));if(!t.length)continue;let n=e=>e.info.hold<d,r=[],i=e=>Math.max(u(e.task.id),...p(e).map(u)),a=(e,t,n)=>{for(let a of e){let e=r.findLast(e=>e.key===n),o=typeof t==`function`?t(e,a):t;e&&i(a)-e.first<=o?e.uses.push(a):r.push({key:n,first:u(a.task.id),uses:[a]})}};a(t.filter(e=>!n(e)),(e,t)=>Math.max(d,Math.min(t.info.hold,...(e?.uses??[]).map(e=>e.info.hold))-d),``);for(let e of[...new Set(t.filter(n).map(e=>e.ingredient.id))]){let n=t.filter(t=>t.ingredient.id===e);a(n,Math.min(...n.map(e=>e.info.hold))/2,e)}r.sort((e,t)=>e.first-t.first||e.key.localeCompare(t.key)),r.forEach((t,n)=>{let r=Math.min(...t.uses.map(e=>e.info.hold)),i=[...new Set(t.uses.map(e=>e.ingredient.name||e.ingredient.id))],a=`Take the ${ms(i)} out of the ${e}.`,o=f({id:`mise:gather-${e}:${n+1}`,units:i.length,title:`Take out of the ${e}`,text:a,hold:r,releaseLead:_s(r,d),extra:{gather:!0,storage:e,access:[{place:e,name:ic(e),items:i.length}]}});for(let e of t.uses)s({from:o.id,to:e.task.id,kind:`fs`}),m(o,e);b.push({g:o,place:e,uses:t.uses,suffix:`${e}:${n+1}`})})}let x=new Map((t.inventory?.tools??_n().tools).map(e=>[e.type,e])),S=new Map;for(let t of e.edges)(t.kind===`fs`||t.kind===`stream`)&&(S.has(t.to)||S.set(t.to,[]),S.get(t.to).push(t.from));let C=new Map,w=t=>{if(C.has(t))return C.get(t);C.set(t,new Set);let n=new Set;for(let r of S.get(t)??[]){let t=e.tasks[r],i=new Set([...w(r),...(t?.tools??[]).filter(e=>e.mode===`reserved`).map(e=>e.type)]);for(let e of t?.returnsTools??[])i.delete(e);for(let e of i)n.add(e)}return C.set(t,n),n},T=new Map,E=new Map;for(let t of Object.values(e.tasks))if(!(t.kind!==`work`||t.gather||t.setUp||!t.tools?.length))for(let e of t.tools){if(E.has(e.type)||E.set(e.type,new Set),E.get(e.type).add(t.id),w(t.id).has(e.type))continue;let n=t.context?.station??`counter`;T.has(e.type)||T.set(e.type,new Map);let r=T.get(e.type),i=r.get(n)??{qty:0,first:1/0,shared:new Set},a=e.shared&&i.shared.has(e.shared)?0:e.qty??1;e.shared&&i.shared.add(e.shared),r.set(n,{qty:i.qty+a,first:Math.min(i.first,u(t.id)),shared:i.shared})}for(let[t,n]of T){let r=new Set([...E.get(t)??[]].map(t=>e.tasks[t]).filter(e=>e?.batch).map(e=>`${e.dishId}|${e.recipeTaskId.split(`#`)[0]}|${e.batch.index}`)),i=new Map;for(let e of r){let t=e.split(`|`).slice(0,2).join(`|`);i.set(t,(i.get(t)??0)+1)}let a=Math.max(0,...i.values()),o=[...n].sort((e,t)=>e[1].first-t[1].first)[0];o&&a>o[1].qty&&(o[1].qty=a)}let D=[];for(let[e,t]of T){let n=x.get(e),r=n?.consumable?1/0:Math.max(1,n?.count??1);for(let[i,a]of[...t].sort((e,t)=>e[1].first-t[1].first||e[0].localeCompare(t[0]))){if(r<=0)break;let t=n?.consumable?1:Math.min(r,a.qty);r-=t,D.push({type:e,station:i,n:t,first:a.first,kept:n?.kept??`cupboard`,consumable:!!n?.consumable})}}let O=e=>x.get(e)?.name??e,k=e=>e.consumable||e.n<=1?`the ${sc(O(e.type),1)}`:`${e.n} ${sc(O(e.type),e.n)}`,A=!n?.setUpBy||n.setUpBy===`auto`?g>1?`tool`:`station`:n.setUpBy,j=e=>A===`tool`?e.kept:A===`type`?e.type:e.station,M=new Map;for(let e of D)M.has(j(e))||M.set(j(e),[]),M.get(j(e)).push(e);let ee=[...M].sort((e,t)=>Math.min(...e[1].map(e=>e.first))-Math.min(...t[1].map(e=>e.first))||e[0].localeCompare(t[0]));for(let[e,t]of ee){t.sort((e,t)=>e.first-t.first||e.type.localeCompare(t.type));let n=[...new Set(t.map(e=>e.station))],r=[...new Set(t.map(e=>e.kept))],i,a,o,c;if(A===`station`)i=`mise:set-up:${e}`,a=`Set up the ${e}`,o=`Get out and set up at the ${e}: ${ms(t.map(k))}.`,c=e;else{let r=n.map(e=>`${ms(t.filter(t=>t.station===e).map(k))} to the ${e}`);i=`mise:get-out:${e}`,a=A===`tool`?`Get out from ${oc(e)}`:`Get out the ${sc(e,2)}`,o=`${A===`tool`?`From ${oc(e)}, bring`:`Bring`} ${r.join(`; `)}.`,c=n[0]}let l=t.reduce((e,t)=>e+(t.consumable?1:t.n),0)+2*(n.length-1)+2*(r.length-1),u=r.map(e=>({place:e,name:oc(e),items:t.filter(t=>t.kept===e).length})),d=f({id:i,operation:`set-up`,units:l,title:a,text:o,hold:1/0,station:c,extra:{setUp:!0,access:u,delivers:t.map(e=>({type:e.type,station:e.station,count:e.n}))}});for(let e of new Set(t.flatMap(e=>[...E.get(e.type)??[]])))s({from:d.id,to:e,kind:`fs`})}let N=n?.putBackSeconds??60;for(let e of b){let t=[...new Set(e.uses.map(e=>e.ingredient.name||e.ingredient.id))];if(!t.length)continue;let n=ic(e.place),r=Math.min(...e.uses.map(e=>e.info.hold)),i=f({id:`mise:put-back:${e.suffix}`,operation:`put-back`,units:t.length,title:`Put back ${gs(e.place)} ${n}`,text:`Put the ${ms(t)} back ${gs(e.place)} ${n}.`,hold:1/0,extra:{putBack:!0,backWithin:Number.isFinite(r)?N:null,storage:e.place,takenOutBy:e.g.id,access:[{place:e.place,name:n,items:t.length}]}});s({from:e.g.id,to:i.id,kind:`fs`});for(let t of new Set(e.uses.map(e=>e.task.id)))s({from:t,to:i.id,kind:`fs`})}}(i,{...e,dishes:(e.dishes??[]).map(e=>({...e,id:e.id??e.recipe?.id}))},r,e=>gc(e,t?.[e])),i.order=function(e){let t=Object.keys(e.tasks),n=new Map(t.map(e=>[e,0])),r=new Map(t.map(e=>[e,[]]));for(let t of e.edges){if(!n.has(t.from)||!n.has(t.to))throw Error(`Edge ${t.from} → ${t.to} references an unknown task`);n.set(t.to,n.get(t.to)+1),r.get(t.from).push(t.to)}let i=t.filter(e=>n.get(e)===0),a=[];for(;i.length>0;){let e=i.shift();a.push(e);for(let t of r.get(e))n.set(t,n.get(t)-1),n.get(t)===0&&i.push(t)}if(a.length!==t.length){let e=new Set(t.filter(e=>!a.includes(e))),n=[],i=new Map,o=null,s=t=>{if(!o){if(i.get(t)===`active`)o=n.slice(n.indexOf(t)).concat(t);else if(i.get(t)!==`done`){i.set(t,`active`),n.push(t);for(let n of r.get(t))e.has(n)&&s(n);n.pop(),i.set(t,`done`)}}};for(let t of e)s(t);throw Error(`Cycle in task graph: ${(o??[...e]).join(` → `)}`)}return a}(i),i}var cl=Object.freeze({weights:{fair:10,idle:8,switch:3,interrupt:5,robust:2,span:1,stable:4,fresh:2,late:10,violation:1e3},switchMatrix:{sameContext:0,any:10,otherTool:15,otherStation:30,afterCleaning:30,measuring:10},minChunkSeconds:180,maxIdleStretchSeconds:480,slackBufferFraction:.1,slackBufferMinSeconds:120,hotHoldSeconds:600,coldHoldSeconds:1200,cleaning:`shared`,endOfSessionCleaning:!0,miseEnPlace:!1,floatWindowSeconds:3600,measuringHandoffWaitSeconds:180,measuringFairnessTolerance:.25,measuringOwnerFocus:90,storageHoldSeconds:{fridge:3600,freezer:600},gatherLeadSeconds:900,gatherSplit:`auto`,setUpBy:`auto`,putBackSeconds:60,units:`grams`,minAppointmentPassiveSeconds:180,leadSeconds:30,preheatMarginSeconds:120,reactionSeconds:30,ackTimeoutSeconds:15,replanThresholdSeconds:90,replanDebounceSeconds:10,stabilityHorizonSeconds:900,searchBudgetMs:1500,replanBudgetMs:600,searchIterations:100,replanIterations:30,seed:1});function ll(e={}){let t={...cl,weights:{...cl.weights},switchMatrix:{...cl.switchMatrix},storageHoldSeconds:{...cl.storageHoldSeconds}};for(let[n,r]of Object.entries(e||{}))r!=null&&(t[n]=n===`weights`||n===`switchMatrix`||n===`storageHoldSeconds`?{...t[n],...r}:r);return t}var ul=Object.freeze({speed:1,capabilities:null,role:`cook`,targetShare:1,maxConcurrentTimers:2,availability:null,placeholder:!1});function dl(e){let t={...ul,...e};return t.speed>0||(t.speed=1),t.targetShare>=0||(t.targetShare=1),t.maxConcurrentTimers>=1||(t.maxConcurrentTimers=2),t}var fl=1/0;function pl(e,t){return(e-t)/1e3}function ml(e,t,n={}){let r=n.slackBuffer||0,i=n.frozen||{},a=e.tasks,o=(e.sequences||[]).filter(e=>a[e.from]&&a[e.to]),s=o.length?function(e,t){let n=e.order,r=new Map(n.map((e,t)=>[e,t])),i=new Map(n.map(e=>[e,0])),a=new Map(n.map(e=>[e,[]]));for(let n of[...e.edges,...t])i.has(n.from)&&i.has(n.to)&&(i.set(n.to,i.get(n.to)+1),a.get(n.from).push(n.to));let o=n.filter(e=>i.get(e)===0),s=[];for(;o.length;){o.sort((e,t)=>r.get(e)-r.get(t));let e=o.shift();s.push(e);for(let t of a.get(e))i.set(t,i.get(t)-1),i.get(t)===0&&o.push(t)}return s.length===n.length?s:n}(e,o):e.order,c=new Map,l=new Map;for(let e of s)c.set(e,[]),l.set(e,[]);for(let t of e.edges)c.has(t.from)&&l.has(t.to)&&(c.get(t.from).push(t),l.get(t.to).push(t));let u=e=>{let t=a[e];return(t.active||0)+(t.passive||0)},d=new Map;for(let e of o)d.has(e.from)||d.set(e.from,[]),d.get(e.from).push(e);let f={},p={};for(let e=s.length-1;e>=0;e--){let i=s[e],o=a[i],l=fl;o.kind===`sink`&&o.serveWindow&&(l=pl(o.serveWindow.target??o.serveWindow.latest,t)-(n.targetLead?.[o.dishId]||0));for(let e of c.get(i))e.kind===`fs`||e.kind===`maxlag`?l=Math.min(l,p[e.to]):e.kind===`stream`&&(l=Math.min(l,f[e.to]-(e.ffLag||0)));l!==fl&&o.kind!==`sink`&&(l-=r),f[i]=l;let m=l===fl?fl:l-u(i);for(let e of c.get(i))e.kind===`stream`&&(m=Math.min(m,p[e.to]-(e.lag||0)));for(let e of d.get(i)||[])m=Math.min(m,p[e.to]-e.lag);d.has(i)&&Number.isFinite(m)&&(l=Math.min(l,m+u(i))),f[i]=l,p[i]=m}let m=function(e){let t=e.tasks,n=new Map;for(let r of e.edges){if(r.kind!==`fs`)continue;let e=t[r.from],i=t[r.to];if(!e||!i||!(e.passive>0)||!e.completion||i.kind===`sink`||i.putBack||(i.active||0)>180)continue;let a=n.get(r.from);(!a||r.to<a)&&n.set(r.from,r.to)}return n}(e);for(let[e,t]of m){if(!Number.isFinite(p[e])||i[t])continue;let n=p[e]+u(e);n<p[t]&&(p[t]=n,f[t]=Math.min(f[t],n+u(t)))}let h={},g=e=>i[e]?Math.max(0,i[e].end-i[e].start):u(e);for(let e of s){if(i[e]){h[e]=i[e].start;continue}let t=a[e].kind===`sink`&&l.get(e).length?-fl:0;for(let n of l.get(e))n.kind===`fs`||n.kind===`maxlag`?t=Math.max(t,h[n.from]+g(n.from)):n.kind===`stream`&&(t=Math.max(t,h[n.from]+(n.lag||0)));h[e]=t}let _={},v=0,y=fl;for(let e of s){let r=a[e],i=-fl,o=r.hold===void 0||r.hold===null?fl:r.hold,s=Number.isFinite(r.releaseLead)?Math.min(r.releaseLead,o):o;Number.isFinite(s)&&Number.isFinite(p[e])&&(i=p[e]-s),n.notBefore&&Number.isFinite(n.notBefore[e])&&(i=Math.max(i,pl(n.notBefore[e],t)));let c=Number.isFinite(i);_[e]={ES:h[e],LF:f[e],LS:p[e],r:i,anchored:c,duration:u(e),slack:Number.isFinite(p[e])?p[e]-h[e]:fl},r.kind===`sink`&&r.serveWindow&&(v=Math.max(v,h[e]-pl(r.serveWindow.latest,t))),r.kind!==`sink`&&Number.isFinite(p[e])&&(y=Math.min(y,p[e]))}for(let e=s.length-1;e>=0;e--){let t=s[e],n=m.get(t);if(!n||i[t]||!Number.isFinite(_[n].r))continue;let r=_[n].r-_[t].duration;r>_[t].r&&(_[t].r=r,_[t].anchored=!0)}let b=new Map;for(let e of s){let t=a[e];if(!t.batch||i[e])continue;let n=`${t.dishId}:${t.recipeTaskId||e}`;b.has(n)||b.set(n,[]),b.get(n).push(e)}for(let e of b.values()){e.sort((e,t)=>a[e].batch.index-a[t].batch.index);for(let t=e.length-2;t>=0;t--){let n=_[e[t]],r=_[e[t+1]];Number.isFinite(r.r)&&n.r>r.r&&(n.r=r.r)}}return{windows:_,criticalPathInfeasible:v>1e-9,criticalShortfall:v,suggestedStart:y===fl?0:y}}function hl(e,t,n){if(!Number.isFinite(n))return e;let r=Math.min(e.LS,t+n);return r===e.LS?e:{...e,LS:r,LF:r+e.duration}}var gl={none:0,clean:0,rinse:1,wash:2},_l=class{constructor(e,t,n=[]){this.instances=new Map;let r=new Map((e.tools||[]).map(e=>[e.type,Math.max(0,Number(e.count)||0)])),i=new Set([...r.keys(),...t]);for(let e of i){let i=r.has(e)?r.get(e):1;!r.has(e)&&!n.some(t=>t.code===`TOOL_NOT_IN_INVENTORY`&&t.tool===e)&&n.push({code:`TOOL_NOT_IN_INVENTORY`,message:`Tool type '${e}' is not in the inventory; assuming one instance.`,tool:e}),i===0&&[...t].includes(e)&&(n.push({code:`TOOL_COUNT_ZERO`,message:`Inventory has zero '${e}'; assuming one instance so the plan can be built.`,tool:e}),i=1);let a=[];for(let t=1;t<=i;t++)a.push({id:`${e}#${t}`,type:e,state:`clean`,dirtySince:0,busyUntil:0,binding:null,cleaningScheduled:!1});this.instances.set(e,a)}}all(e){return this.instances.get(e)||[]}bound(e,t){return t&&this.all(e).find(e=>e.binding===t)||null}dirtyCandidate(e,t){let n=this.all(e).filter(e=>e.binding===null&&e.busyUntil<=t&&e.state!==`clean`&&!e.cleaningScheduled);return n.sort((e,t)=>e.dirtySince-t.dirtySince||e.id.localeCompare(t.id)),n[0]||null}nextFreeTime(e,t){let n=1/0;for(let r of this.all(e))r.binding===null&&r.busyUntil>t&&(n=Math.min(n,r.busyUntil));return n}acquire(e,{until:t,binding:n=null}){e.busyUntil=Math.max(e.busyUntil,t),n&&(e.binding=n)}release(e,t,n=`rinse`,{unbind:r=!0}={}){e.busyUntil=Math.max(e.busyUntil,t),r&&(e.binding=null),(n&&n!==`none`&&gl[n]>gl[e.state]||n&&n!==`none`&&e.state===`clean`)&&(e.state=n,e.dirtySince=t)}markCleaned(e,t){e.state=`clean`,e.cleaningScheduled=!1,e.busyUntil=Math.max(e.busyUntil,t)}dirtyInstances(){let e=[];for(let t of this.instances.values())for(let n of t)n.state!==`clean`&&e.push(n);return e}},eu=class{constructor(e){this.appliances=new Map;for(let t of e.appliances||[]){let e=[];for(let n=0;n<Math.max(1,Number(t.slots)||1);n++)e.push({busyUntil:0,holder:null});this.appliances.set(t.type,{type:t.type,slots:e,mode:null,modes:!!t.modes,modeSwitchSeconds:t.modeSwitchSeconds||0})}}has(e){return this.appliances.has(e)}get(e){return this.appliances.get(e)}freeSlot(e,t,n=null){let r=this.freeSlots(e,t,n,1);return r?r[0]:null}freeSlots(e,t,n=null,r=1){let i=this.appliances.get(e);if(!i)return null;let a=Math.min(Math.max(1,r),i.slots.length);if(i.modes&&n&&i.mode!==n)return i.slots.some(e=>e.busyUntil>t)?null:i.slots.slice(0,a);let o=i.slots.filter(e=>e.busyUntil<=t);return o.length>=a?o.slice(0,a):null}nextFreeTime(e,t){let n=this.appliances.get(e);if(!n)return 1/0;let r=1/0;for(let e of n.slots)e.busyUntil>t&&(r=Math.min(r,e.busyUntil));return r}acquire(e,t,{until:n,holder:r,mode:i=null}){let a=this.appliances.get(e);t.busyUntil=Math.max(t.busyUntil,n),t.holder=r,a.modes&&i&&(a.mode=i)}heldBy(e,t){let n=this.appliances.get(e);return n?n.slots.filter(e=>e.holder===t&&e.busyUntil>0):[]}handOver(e,{until:t,holder:n}){e.busyUntil=t,e.holder=n}setMode(e,t){let n=this.appliances.get(e);n&&(n.mode=t)}},tu=class{constructor(e){this.stations=new Map;for(let t of e.stations||[]){let e=[];for(let n=0;n<Math.max(1,Number(t.count)||1);n++)e.push({busyUntil:0});this.stations.set(t.type,{type:t.type,slots:e})}for(let t of e.holding||[]){let e=[];for(let n=0;n<Math.max(1,Number(t.slots)||1);n++)e.push({busyUntil:0});this.stations.set(t.type,{type:t.type,slots:e,holding:!0,keeps:t.keeps})}}has(e){return this.stations.has(e)}isHolding(e){return!!this.stations.get(e)?.holding}freeCount(e,t){let n=this.stations.get(e);return n?n.slots.filter(e=>e.busyUntil<=t).length:1/0}freeSlot(e,t){let n=this.stations.get(e);return n?n.slots.find(e=>e.busyUntil<=t)||null:{busyUntil:0,virtual:!0}}nextFreeTime(e,t){let n=this.stations.get(e);if(!n)return 1/0;let r=1/0;for(let e of n.slots)e.busyUntil>t&&(r=Math.min(r,e.busyUntil));return r}acquire(e,t){e.virtual||(e.busyUntil=Math.max(e.busyUntil,t))}};function nu(e,t){return!!e&&!!t&&!!e.activity&&e.activity===t.activity}function ru(e,t,n){if(!t)return 0;if(!e)return n.any;if(e.task&&e.task===t.task)return n.sameContext;if(nu(e,t))return n.measuring??n.any;if(e.station===t.station&&(e.tool||null)===(t.tool||null))return n.any;let r=n.any;return e.station===t.station?r+=n.otherTool??15:r+=n.otherStation??30,(e.station===`sink`||e.soil===`wash`)&&(r+=n.afterCleaning),r}function iu(e,t){return!e||!t?!1:nu(e,t)?!0:e.station===t.station&&(e.tool||null)===(t.tool||null)}function au({p:e,task:t,setup:n,loads:r,expected:i,policy:a,isCleaning:o,continuesChain:s}){let c=a.weights,l=Math.max(1,i[e.id]||1),u=((r[e.id]||0)-l)/l,d=n;return d+=c.fair*60*u,d+=30*(1/e.speed-1)*(t.active||0)/60,o&&a.cleaning===`dedicated`&&e.role!==`cleaner`&&(d+=600),!o&&a.cleaning===`dedicated`&&e.role===`cleaner`&&(d+=120),s&&(d-=20),d+=10*(e.timers?e.timers.length:0)}var Z=1/0;function ou(e){return!!e&&e.operation===`measure`}function su(e){return!!e&&e.operation===`gather`}function cu(e){return!!e&&e.operation===`set-up`}var lu={critical:0,timed:1,relaxed:2};function uu(e,t){return e<t?-1:+(e>t)}function du(e,t,n,r={}){let i=t.policy,a=r.now||0,o=[],s=[],c=t.participants.filter(e=>e.role!==`spectator`).map(e=>({id:e.id,name:e.name,speed:e.speed,caps:e.capabilities?new Set(e.capabilities):null,role:e.role,targetShare:e.targetShare,maxTimers:e.maxConcurrentTimers,placeholder:!!e.placeholder,avail:e.availabilityRel||[[-Z,Z]],freeAt:a,lastContext:null,load:0,timers:[],blocked:[],items:[],lastItemEnd:a}));if(c.length===0)return o.push({code:`NO_PARTICIPANTS`,message:`Nobody is cooking yet: add participants (or expected participants) to get a plan.`}),{items:[],participants:c,loads:{},expected:{},diagnostics:o,dishes:e.dishes.map(e=>({dishId:e.id,plannedServeRel:null,spread:0,lastFinishRel:null})),done:!1,runtime:new Map,log:s};let l=new Map(c.map(e=>[e.id,e]));function u(e,t,n){return e.avail.some(([e,r])=>e<=t&&n<=r)}function d(e,t){let n=Z;for(let[r,i]of e.avail)r>t&&(n=Math.min(n,r)),i>t&&(n=Math.min(n,i));return n}let f=new Set;for(let t of Object.values(e.tasks)){for(let e of t.tools||[])f.add(e.type);for(let e of t.returnsTools||[])f.add(e)}let p=new _l(t.inventory,f,o),m=new eu(t.inventory),h=new tu(t.inventory),g=new Map,_=Math.max(0,...Object.values(i.switchMatrix||{}).filter(Number.isFinite));function v(e,t,n){let r=e.access;if(!r?.length||!(n>0))return[];let i=r.map(e=>(e.items||0)+1),a=i.reduce((e,t)=>e+t,0),o=0;return r.map((e,r)=>{let s=n*i[r]/a,c={place:e.place,offset:o,start:t+o,end:t+o+Math.min(s,10+6*(e.items||0))};return o+=s,c})}function y(e,t){for(let n of v(e,t,e.active||0))for(let{start:e,end:r}of g.get(n.place)||[])if(e<n.end+_&&n.start<r)return{place:n.place,retry:Math.max(t+1,r-n.offset)};return null}let b={rinse:t.inventory.cleaning?.rinseSeconds??20,wash:t.inventory.cleaning?.washSeconds??90},x=new Map,S=new Map;for(let t of e.order)x.set(t,[]),S.set(t,[]);for(let t of e.edges)x.has(t.from)&&S.has(t.to)&&(x.get(t.from).push(t),S.get(t.to).push(t));let C=new Map;for(let t of e.order){let r=e.tasks[t];C.set(t,{id:t,task:r,status:`pending`,start:null,activeEnd:null,end:null,participant:null,chunks:null,fixedStart:null,fixedParticipant:null,waitedFor:null,readySince:null,window:n[t]?{...n[t]}:{ES:0,LS:Z,LF:Z,r:-Z,anchored:!1,duration:0,slack:Z},boundTools:[],appointmentFor:null})}let w=[],T=0,E=[],D=r.frozen||{done:[],running:[]},O=[],k=[];for(let e of D.done||[]){let t=C.get(e.taskId||e.uuid);t?(t.start=e.start,t.activeEnd=e.end-(t.task.passive||0),t.end=e.end,t.participant=e.participantId,t.status=t.end>a+1e-9?`placed`:`done`,t.frozenItem=e,t.end>a+1e-9?O.push(t):t.task.operation===`preheat-oven`&&t.task.appliance&&t.task.appliance.mode&&m.setMode(t.task.appliance.type,t.task.appliance.mode)):k.push({...e,done:!0})}for(let e of D.running||[]){let t=C.get(e.taskId||e.uuid);if(!t){k.push(e);continue}let n=l.get(e.participantId);t.status=`placed`,t.start=e.start,t.participant=e.participantId,t.activeEnd=a+Math.max(0,e.remainingActive||0),t.end=t.activeEnd+(t.task.passive||0),t.frozenItem=e;let r=n?n.freeAt:null;if(n&&(n.freeAt=Math.max(n.freeAt,t.activeEnd),n.lastContext=N(t.task),n.load+=(t.task.active||0)*(t.task.tedium||1)),Array.isArray(e.chunks)&&e.chunks.length){t.chunks=e.chunks.map(e=>({participant:e.participantId,from:e.from,to:e.to,start:e.start,activeEnd:e.activeEnd,end:e.activeEnd+(t.task.passive||0),own:Math.max(0,e.activeEnd-e.start)})),t.start=Math.min(t.start,...t.chunks.map(e=>e.start)),t.activeEnd=Math.max(...t.chunks.map(e=>e.activeEnd)),t.end=t.activeEnd+(t.task.passive||0);for(let e of t.chunks){let n=l.get(e.participant);n&&e.activeEnd>a&&(n.freeAt=Math.max(n.freeAt,e.activeEnd),n.lastContext=N(t.task))}n&&(n.freeAt=Math.max(r,...t.chunks.filter(e=>e.participant===n.id).map(e=>e.activeEnd)))}O.push(t);for(let n of v(t.task,t.start,t.activeEnd-t.start))n.end<=a||(g.has(n.place)||g.set(n.place,[]),g.get(n.place).push({start:n.start,end:n.end,participantId:e.participantId,uuid:e.uuid||e.taskId}))}for(let e of D.appointments||[]){let t=l.get(e.participantId);t&&e.end>a&&t.blocked.push({start:e.start,end:e.end,uuid:e.uuid})}for(let e of C.values())e.frozenItem&&e.status===`done`&&V(e,B(e.task))&&O.push(e);for(let e of O){let t=B(e.task);if(!t)continue;let n=m.freeSlot(t.type,a,t.mode)||m.get(t.type).slots.find(e=>e.busyUntil!==Z)||m.get(t.type).slots[0];m.acquire(t.type,n,{until:V(e,t)?Z:e.end,holder:e.id,mode:t.mode}),e.task.operation===`preheat-oven`&&t.mode&&(e.setsMode=t)}let A=r.preferAssignments instanceof Map?new Map(r.preferAssignments):new Map(Object.entries(r.preferAssignments||{}));for(let[e,t]of Object.entries(r.stageGroups||{}))for(let n of t||[])A.has(n)||A.set(n,e);let j=(i.weights.stable||0)*60,M=r.chunkPlan||{},ee=r.priorityOffsets||{};function N(e){let t=e.context||{};return{dish:t.dish||e.dishId,station:t.station||`counter`,tool:t.tool||null,task:e.id,soil:e.tools?.some(e=>e.soil===`wash`)?`wash`:null,activity:ou(e)?`measure`:su(e)?`gather`:cu(e)?`set-up`:null}}let te={owner:null};function P(e,t,n,r){let a=te.owner?l.get(te.owner):null;if(!a){let e=function(){let e=0;for(let t of C.values())t.status===`pending`&&ou(t.task)&&(e+=t.task.active||0);return e}()+(i.switchMatrix?.measuring??10)*4,t=n.filter(t=>!G(t.p,r,r+e/t.p.speed));return{cands:t.length?t:n}}if(function(e){let t=Math.max(1,ae[e.id]||1);return(F[e.id]||0)>t*(1+(i.measuringFairnessTolerance??.25))}(a))return{cands:n};let o=n.find(e=>e.p.id===a.id);if(o)return{cands:[o]};let s=!Number.isFinite(e.window.LS)||a.freeAt<=e.window.LS+1e-9;return a.freeAt-r<=(i.measuringHandoffWaitSeconds??180)&&s?{wait:a.freeAt}:{cands:n}}function ne(e,t){return te.owner===e.id&&t.some(e=>e.status===`pending`&&ou(e.task))}let F={},re={},I=Object.values(e.tasks).reduce((e,t)=>e+(t.active||0)*(t.tedium||1),0),ie=c.reduce((e,t)=>e+t.targetShare,0)||1;for(let e of c)F[e.id]=e.load,re[e.id]=I*(e.targetShare/ie);let ae={...re};function oe(){let e=c.reduce((e,t)=>e+(F[t.id]||0),0),t=I*.25;for(let n of c)re[n.id]=Math.max(e,t)*(n.targetShare/ie)}function se(e,t){let n=Math.max(1,e.task.units||1),r=e.chunks&&e.chunks.length?e.chunks:[{from:1,to:n,start:e.start,activeEnd:e.activeEnd,own:e.ownActive}],i=-Z;for(let e of r){if(e.from>t)continue;let n=e.to-e.from+1,r=Math.min(t,e.to)-e.from+1,a=Math.min(e.own??Z,e.activeEnd-e.start);i=Math.max(i,e.start+a*r/n,e.activeEnd-a*(n-r)/n)}return i===-Z?e.start:i}function ce(e,t){return e.units?se(t,e.units.from+1)+(e.handoff||0):t.start+(e.lag||0)}function le(e,t){if(!e.units)return t.activeEnd+(e.ffLag||0);let n=t.task.perUnit||0;return se(t,e.units.to)+(e.ffLag||0)+n*(e.units.of-e.units.to)}function ue(e){let t=-Z;for(let n of S.get(e.id)||[]){let e=C.get(n.from);if(!e||e.status===`pending`)return null;n.kind===`fs`||n.kind===`maxlag`?t=Math.max(t,e.end):n.kind===`stream`&&(t=Math.max(t,ce(n,e)))}return t===-Z?0:t}function de(t,n){if(!su(t.task)||!Number.isFinite(t.task.hold))return!1;let r=new Set((x.get(t.id)||[]).filter(t=>(t.kind===`fs`||t.kind===`maxlag`)&&!e.tasks[t.to]?.putBack).map(e=>e.to));return!r.size||[...r].some(e=>{let t=C.get(e)?.window;return t&&Number.isFinite(t.r)&&t.r>n+1e-9})||[...r].some(e=>{let r=C.get(e)?.window;return!r||!Number.isFinite(r.LS)||r.LS-n>t.task.hold})?!1:[...r].every(i=>(S.get(i)||[]).every(i=>{if(i.from===t.id||r.has(i.from)||i.kind===`maxlag`||su(e.tasks[i.from]))return!0;let a=C.get(i.from);return!a||a.status===`pending`?!1:i.kind===`stream`?ce(i,a)<=n+1e-9:a.end<=n+1e-9}))}function fe(e,t,n,r){let i=(e.task.active||0)/t.speed,a=-Z;for(let t of S.get(e.id)||[]){if(t.kind!==`stream`)continue;let e=C.get(t.from);e&&e.status!==`pending`&&e.end!==null&&(a=Math.max(a,le(t,e)))}return Math.max(0,a-(n+r+i))}function pe(e,t,n){let r=t.p,a=fe(e,r,n,t.setup)+(i.fillerDelaySeconds??15);if(a<(i.minFillerSeconds??60))return null;let o=null;for(let t of C.values()){if(t===e||t.status!==`pending`||!t.task.batch||t.isCleaning||t.fixedStart!==null)continue;let s=t.task;if(s.kind===`sink`||(s.passive||0)>0||B(s)||U(s)||s.access||ct(s,n,t)<1||s.requires&&s.requires.length&&r.caps&&!s.requires.every(e=>r.caps.has(e)))continue;let c=ue(t);if(c===null||c>n+1e-9)continue;let l=ru(r.lastContext,N(s),i.switchMatrix),d=(s.active||0)/r.speed,f=ru(N(s),N(e.task),i.switchMatrix);if(l+d+f>a+1e-9||fe(t,r,n,l)>1e-9||!u(r,n,n+l+d)||G(r,n,n+l+d+f)||Number.isFinite(t.window.r)&&t.window.r>n+1e-9&&!me(t,n+l+d)||!R(t,n).ok)continue;let p=he(t);(!o||ge(p,o.key)<0)&&(o={x:t,key:p})}return o?o.x:null}function me(e,t){let n=Number.isFinite(e.task.hold)?e.task.hold:Z;return!Number.isFinite(n)||(x.get(e.id)||[]).every(r=>{let i=C.get(r.to);return!i||i.task.kind===`sink`||(S.get(i.id)||[]).every(r=>{if(r.from===e.id)return!0;let i=C.get(r.from);return!i||i.status===`pending`?!1:(r.kind===`stream`?ce(r,i):i.end)<=t+n+1e-9})})}function he(e){let t=e.task.completion?lu[e.task.completion.urgency]??2:2,n=+!e.window.anchored,r=i.miseEnPlace&&((ou(e.task)||su(e.task)||cu(e.task))&&!e.window.anchored||e.task.putBack&&Number.isFinite(e.window.LS))?0:1;return[e.fixedStart===null?e.isCleaning?1:2:0,r,t,e.window.LS+(ee[e.id]||0),e.task.batch?e.task.batch.index:0,n,-(e.task.tedium||1),e.id]}function ge(e,t){for(let n=0;n<e.length;n++)if(e[n]!==t[n])return typeof e[n]==`string`?uu(e[n],t[n]):e[n]-t[n];return 0}function _e(e,t){return`${e.dishId}:${t}:b${e.batch?e.batch.index:0}`}function et(e,t){let n=`${e.dishId}:${t}`;return e.batch?`${n}#b${e.batch.index}`:n}function L(e){if(e._predKeys)return e._predKeys;let t=new Set;for(let n of S.get(e.id)||[]){let e=C.get(n.from);if(e)for(let n of e.task.outputs||[])t.add(et(e.task,n.id))}return e._predKeys=t,t}let tt=new Set(e.buffers.map(e=>e.carrier).filter(Boolean));function nt(n,r){if(!(n.batch&&n.unitStream))return 1/0;let i=e.buffers.find(e=>e.carrier===r&&(e.from===n.id||e.to===n.id)),a=i?i.capPerCarrier:null;if(!a){let e=(t.inventory.tools||[]).find(e=>e.type===r);e&&e.capacity&&e.capacity.unit===n.unitStream&&(a=e.capacity.number)}return a?Math.max(1,Math.ceil(n.units/a)):1}let rt=new Set([`kitchen-scale`,`precision-scale`,`towel`,`parchment-paper`,`cling-film`,`cover`,`cooling-rack`,`serving-plate`]);function it(e,t){let n=e.lastUse;return!n||n.dishId!==t.dishId?!1:n.recipeTaskId===t.recipeTaskId||t.unitStream&&n.unitStream===t.unitStream?!0:!!n.feeds&&(x.get(t.id)||[]).some(e=>e.kind!==`maxlag`&&n.feeds.includes(e.to))}function at(e,t){return rt.has(e.type)?`none`:e.soil||t.soil||`rinse`}function ot(e,t){let n=L(e),r=[];for(let i of e.task.tools||[])for(let a of t){let t=a.type===i.type?p.all(i.type).find(e=>e.id===a.instanceId):null;t&&!r.some(e=>e.instance===t)&&r.push({instance:t,type:i.type,mode:i.mode||`active`,soil:at(i,e.task),reserved:i.mode===`reserved`,inherited:!!t.binding&&n.has(t.binding)})}return r}function R(e,t){let n=e.task,r=[],i=L(e);for(let a of n.tools||[]){let s=at(a,n),c=a.mode===`reserved`,l=e.boundTools.filter(e=>e.type===a.type&&(e.reserved||e.returned));if(l.length){for(let e of l)r.some(t=>t.instance===e.instance)||r.push({instance:e.instance,type:a.type,mode:a.mode||`active`,soil:s,reserved:!0,inherited:!0,again:!0});continue}let u=p.all(a.type).filter(e=>e.binding&&i.has(e.binding)&&!r.some(t=>t.instance===e));if(u.length){if(n.batch&&n.unitStream){if(!u.every(t=>(S.get(e.id)||[]).some(e=>{let r=C.get(e.from)?.task;return r&&r.batch&&r.batch.index===n.batch.index&&r.batch.of===n.batch.of&&(r.outputs||[]).some(e=>et(r,e.id)===t.binding)}))&&p.all(a.type).length<n.batch.of&&[...C.values()].some(t=>t.status===`pending`&&t!==e&&t.task.dishId===n.dishId&&t.task.recipeTaskId===n.recipeTaskId&&t.task.batch&&t.task.batch.index<n.batch.index))return{ok:!1,bindings:[],missingType:a.type,needsCleaning:null,waitUntil:Z};let r=Math.min(u.length,nt(n,a.type));if(u=u.filter(e=>e.busyUntil<=t+1e-9).slice(0,r),u.length<r){let e=p.all(a.type).filter(e=>e.binding&&i.has(e.binding)).map(e=>e.busyUntil).sort((e,t)=>e-t)[0];return{ok:!1,bindings:[],missingType:a.type,needsCleaning:null,waitUntil:e??Z}}}else{let e=u.find(e=>e.busyUntil>t+1e-9);if(e)return{ok:!1,bindings:[],missingType:a.type,needsCleaning:null,waitUntil:e.busyUntil}}for(let e of u)r.push({instance:e,type:a.type,mode:a.mode||`active`,soil:s,reserved:!0,inherited:!0});continue}let d=Math.max(1,a.qty||1),f=p.all(a.type).length;d>f&&(o.some(e=>e.code===`TOOL_QTY_CAPPED`&&e.tool===a.type)||o.push({code:`TOOL_QTY_CAPPED`,message:`'${n.title}' asks for ${d} × ${a.type} but the kitchen has ${f}; using ${f}.`,tool:a.type,task:e.id}),d=f);for(let e=0;e<d;e++){let e=null,i=p.bound(a.type,_e(n,a.type));if(i&&!r.some(e=>e.instance===i)){if(i.busyUntil>t+1e-9)return{ok:!1,bindings:[],missingType:a.type,needsCleaning:null,waitUntil:i.busyUntil};e=i}if(!e){let i=new Set((n.outputs||[]).map(e=>e.id));for(let o of p.all(a.type)){if(!o.binding||r.some(e=>e.instance===o))continue;let s=[...C.values()].find(e=>e.status===`pending`&&L(e).has(o.binding));if(s&&s.task.kind!==`sink`&&[...i].some(e=>L(s).has(et(n,e)))&&s.task.dishId===n.dishId){if(o.busyUntil>t+1e-9)return{ok:!1,bindings:[],missingType:a.type,needsCleaning:null,waitUntil:o.busyUntil};e=o;break}}}if(!e){let i=p.all(a.type).filter(e=>e.binding===null&&e.busyUntil<=t+1e-9&&!r.some(t=>t.instance===e)),o=n.context?.station||null,s=e=>it(e,n)?0:e.state===`clean`?e.lastUse?e.lastUse.station===o?1:3:2:9;(e=i.filter(e=>s(e)<9).sort((e,t)=>s(e)-s(t)||uu(e.id,t.id))[0]||null)&&e.state!==`clean`&&(e.cleaningScheduled=!1)}if(!e){let i=new Set((n.outputs||[]).map(e=>e.id));for(let o of p.all(a.type)){if(!o.binding||r.some(e=>e.instance===o))continue;let s=[...C.values()].find(e=>e.status===`pending`&&L(e).has(o.binding));if(s&&s.task.kind===`sink`&&[...i].some(e=>L(s).has(et(n,e)))&&s.task.dishId===n.dishId){if(o.busyUntil>t+1e-9)return{ok:!1,bindings:[],missingType:a.type,needsCleaning:null,waitUntil:o.busyUntil};e=o;break}}}if(!e){let e=p.dirtyCandidate(a.type,t);return{ok:!1,bindings:[],missingType:a.type,needsCleaning:e,waitUntil:p.nextFreeTime(a.type,t)}}r.push({instance:e,type:a.type,mode:a.mode||`active`,soil:s,reserved:c})}}return{ok:!0,bindings:r}}function z(e,t,n){let r=1/0;for(let i of e.tools||[]){if(t.some(e=>e.type===i.type&&(e.reserved||e.inherited||tt.has(e.type))))continue;let a=p.all(i.type).filter(t=>t.binding===null&&t.busyUntil<=n+1e-9&&(t.state===`clean`||it(t,e))).length;r=Math.min(r,Math.floor(a/Math.max(1,i.qty||1)))}return r}function B(e){return e.appliance&&m.has(e.appliance.type)?{type:e.appliance.type,mode:e.appliance.mode||null,slots:Math.max(1,e.appliance.slots||1)}:e.context?.station===`hob`&&m.has(`hob`)?{type:`hob`,mode:null,slots:1}:null}function V(e,t){return!t||e.task.operation===`preheat-oven`||!(e.task.passive>0)?!1:(x.get(e.id)||[]).some(e=>{if(e.kind!==`fs`)return!1;let n=C.get(e.to);return n&&n.status===`pending`&&n.task.operation!==`preheat-oven`&&B(n.task)?.type===t.type})}function st(e,t){if(!t)return[];let n=[];for(let r of S.get(e.id)||[])if(r.kind===`fs`)for(let e of m.heldBy(t.type,r.from))n.includes(e)||n.push(e);return n}function H(e,t,n){let r=st(e,t);return r.length?r:m.freeSlots(t.type,n,t.mode,e.task.operation===`preheat-oven`?1:t.slots)}function U(e){return e.context?.station===`fridge`&&h.has(`fridge`)&&(e.passive||0)>0?`fridge`:null}function W(e){let t=e.context?.station;return!t||!h.has(t)||h.isHolding(t)||su(e)||cu(e)||e.putBack?null:t}function ct(e,t,n=null){let r=W(e);if(!r)return 1/0;let a=t+(e.active||0)+(i.switchMatrix?.otherStation??30),o=0;for(let e of C.values())e!==n&&e.status===`pending`&&e.fixedStart!==null&&e.fixedStart!==void 0&&e.fixedStart<a&&e.fixedStart+(e.task.active||0)>t&&W(e.task)===r&&o++;let s=new Set((S.get(n?.id)||[]).map(e=>`${e.from}@done`));for(let e of lt(r))e.start<a&&e.end>t&&!s.has(e.uuid)&&o++;return h.freeCount(r,t)-o}function lt(t){let n=[];for(let r of c)for(let i of r.blocked){if(!String(i.uuid).endsWith(`@done`))continue;let r=e.tasks[String(i.uuid).slice(0,-5)];r&&W(r)===t&&n.push(i)}return n}function ut(e,t){if(e.fixedStart!==null&&e.fixedStart!==void 0)return null;let n=e.task,r=L(e),a=t+(n.active||0)+b.wash+(i.switchMatrix?.afterCleaning??30);for(let i of n.tools||[]){let n=p.all(i.type);if(n.some(e=>e.binding&&r.has(e.binding)))continue;let o=0,s=Z;for(let r of C.values()){if(r===e||r.status!==`pending`||r.fixedStart===null||r.fixedStart===void 0||r.fixedStart>=a)continue;let c=(r.task.tools||[]).find(e=>e.type===i.type);if(!c)continue;let l=L(r);n.some(e=>e.binding&&l.has(e.binding))||(o+=Math.max(1,c.qty||1),s=Math.min(s,Math.max(t+1,r.fixedStart)+(r.task.active||0)))}if(o&&n.filter(e=>e.binding===null).length-o<Math.max(1,i.qty||1))return{type:i.type,retry:s}}return null}function dt(e){let t=e.task;if((t.passive||0)>0||t.appliance||B(t))return!0;let n=L(e);return(t.tools||[]).some(e=>e.mode===`reserved`&&!p.all(e.type).some(e=>e.binding&&n.has(e.binding)))}function ft(e,t){let n=W(e),r=h.nextFreeTime(n,t);for(let e of C.values())e.status===`pending`&&e.fixedStart!==null&&e.fixedStart!==void 0&&W(e.task)===n&&e.fixedStart+(e.task.active||0)>t&&(r=Math.min(r,e.fixedStart+(e.task.active||0)));for(let e of lt(n))e.end>t&&(r=Math.min(r,e.end));return r}function G(e,t,n,{soft:r=!1}={}){let i=e.blocked.filter(e=>e.start<n&&t<e.end&&!(r&&String(e.uuid).includes(`@check`)));return i.length?i.reduce((e,t)=>t.start<e.start?t:e):null}function pt(e,t,n,r=`clean:${e.id}:${++T}`){let i=e.state===`wash`?`wash`:`rinse`,a=b[i],o={id:r,dishId:t?t.dishId:null,recipeTaskId:null,operation:`clean`,title:`Wash ${e.type}`,instructions:`${i===`wash`?`Wash`:`Rinse`} the ${e.type} (${e.id})${t?` so it is ready for ${t.title.toLowerCase()}`:``}`,units:1,unitStream:null,batch:null,active:a,passive:0,timeModel:`fixed`,perUnit:0,attention:`attended`,divisible:`none`,preemptible:`anywhere`,resumeCost:10,completion:null,context:{dish:t?t.dishId:`kitchen`,station:`sink`,tool:e.type},tedium:1.5,requires:[],tools:[],appliance:null,returnsTools:[],hold:Z,outputs:[],inputs:[],kind:`work`},s=t?C.get(t.id).window:null,c={id:r,task:o,status:`pending`,start:null,activeEnd:null,end:null,participant:null,chunks:null,fixedStart:null,fixedParticipant:null,waitedFor:null,readySince:n,isCleaning:!0,cleans:e,window:{ES:n,LS:s&&Number.isFinite(s.LS)?s.LS-a:n+3600,LF:Z,r:-Z,anchored:!1,duration:a,slack:Z},boundTools:[]};return e.cleaningScheduled=!0,w.push(c),C.set(r,c),S.set(r,[]),x.set(r,[]),c}function mt(e,t,n,r=null,a=i.leadSeconds){let o=null,s=Z;for(let l of c){if(l.timers=l.timers.filter(t=>t.firesAt>e.activeEnd),l.timers.length>=l.maxTimers||!u(l,t-a,t+n)||G(l,t-a,t+n)||l.freeAt>Math.max(t-a,l.id===e.participant?e.activeEnd:-Z)+1e-9)continue;let c=Math.max(1,re[l.id]),d=i.weights.fair*60*((F[l.id]||0)-c)/c;d+=10*l.timers.length,l.id===e.participant&&(d-=10),r&&A.get(r)===l.id&&(d-=j),d<s&&(s=d,o=l)}return o}function ht(e){let t=e.task.completion;if(!t||!(e.task.passive>0)||t.urgency===`relaxed`)return;if(e.task.passive<(i.minAppointmentPassiveSeconds??180)){let t=l.get(e.participant);t&&(t.freeAt=Math.max(t.freeAt,e.end),t.load+=(e.end-e.activeEnd)*.5,F[t.id]=t.load);return}let n=(x.get(e.id)||[]).filter(e=>e.kind===`fs`).map(e=>C.get(e.to)).filter(e=>e&&e.status===`pending`).filter(t=>t.task.kind!==`sink`&&!t.task.putBack&&(t.task.active||0)<=180&&(t=>(S.get(t.id)||[]).every(t=>{if(t.from===e.id)return!0;let n=C.get(t.from);return!n||n.status===`pending`?!1:(t.kind===`stream`?ce(t,n):n.end)<=Math.max(e.end,a)+1e-9}))(t)).sort((e,t)=>uu(e.id,t.id))[0]||null;if(e.end<=a&&!n)return;let r=Math.max(e.end,a),s=n?n.task.active||t.duration||30:t.duration||30,u=n?n.id:`${e.id}@done`,d=Math.min(i.leadSeconds,r-a),f=mt(e,r,s,u,d),p=r;if(!f){let n=t.late??60,a=[...new Set(c.flatMap(e=>e.blocked.filter(e=>e.end>r-i.leadSeconds&&e.end<=r+n+1e-9).map(e=>e.end)))].sort((e,t)=>e-t);for(let t of a){let n=Math.max(r,t),i=Math.max(0,n-t);if(f=mt(e,n,s,u,i)){p=n,d=i;break}}}if(!f)o.push({code:`NO_APPOINTMENT_HOLDER`,message:`Nobody is free to handle the end of '${e.task.title}'; it will be an interrupt.`,task:e.id});else{if(f.timers.push({firesAt:e.end,taskId:e.id}),f.blocked.push({start:p-d,end:p+s/f.speed,uuid:u}),n?(n.fixedStart=p,n.fixedParticipant=f.id,n.appointmentFor=e.id,e.appointment={holder:f.id,uuid:n.id,dur:s}):e.appointment={holder:f.id,uuid:`${e.id}@done`,dur:s,synthetic:!0},e.task.attention===`monitored`&&e.task.checkInterval>0)for(let t=e.activeEnd+e.task.checkInterval;t<e.end-1;t+=e.task.checkInterval){let n=e.task.checkDuration||10;f.freeAt>t+1e-9||G(f,t,t+n)||(f.blocked.push({start:t,end:t+n,uuid:`${e.id}@check${Math.round(t)}`}),E.push(_t({uuid:`${e.id}@check${Math.round(t)}`,taskId:e.id,kind:`check`,participantId:f.id,start:t,end:t+n,title:`Check: ${e.task.title}`,instructions:`Have a look: ${e.task.instructions||e.task.title}`,task:e.task,window:{earliest:t-e.task.checkInterval/2,latest:t+e.task.checkInterval/2},urgency:`timed`})))}e.appointment.synthetic&&E.push(_t({uuid:e.appointment.uuid,taskId:e.id,kind:`appointment`,participantId:f.id,start:p,end:p+s/f.speed,title:`Finish: ${e.task.title}`,instructions:function(e){let t=(x.get(e.id)||[]).filter(e=>e.kind===`fs`).map(e=>C.get(e.to)).filter(e=>e&&e.task.kind!==`sink`&&!e.task.putBack).sort((e,t)=>uu(e.id,t.id))[0],n=(x.get(e.id)||[]).some(e=>C.get(e.to)?.task.kind===`sink`),r=t?` Next: ${t.task.instructions||t.task.title}`:n?` It is ready to serve.`:``;return`The time is up: ${e.task.title}.${r}`}(e),task:e.task,window:{earliest:e.end-(t.early||0),latest:e.end+(t.late||60)},urgency:t.urgency,timer:{title:e.task.title,durationSeconds:e.task.passive,firesAt:e.end}}))}}function gt(e,t,n){let r=e.unitStream?/s$/.test(e.unitStream)?e.unitStream:`${e.unitStream}s`:`units`,i=t===n?`${r.replace(/s$/,``)} ${t}`:`${r} ${t}–${n}`;return`${e.instructions||e.title} (${i} of ${e.units})`}function _t(e){return{uuid:e.uuid,taskId:e.taskId,kind:e.kind,participantId:e.participantId,start:e.start,end:e.end,status:`planned`,title:e.title,instructions:e.instructions,dishId:e.task?e.task.dishId:null,context:e.task?{dish:e.task.dishId||e.task.context?.dish||null,station:e.task.context?.station||`counter`,tool:e.task.context?.tool||null,activity:ou(e.task)?`measure`:null}:null,units:e.units||null,inputsFrom:[],outputsTo:[],preemptible:e.task&&e.task.preemptible||`never`,urgency:e.urgency||null,window:e.window||null,timer:e.timer||null,dependencies:e.dependencies||[],tools:e.tools||[],passiveUntil:e.passiveUntil||null,setupSeconds:e.setupSeconds||0,waitedFor:e.waitedFor||null}}function en(e,t,n,r,i){let a=e.task,o=[],s=a.outputs&&a.outputs[0]?a.outputs[0].id:null,c=s?et(a,s):_e(a,`x`),l=new Set(a.returnsTools||[]);for(let n of t||[]){let t=n.instance,s=tt.has(n.type),u=null;(n.reserved||n.inherited||s)&&!l.has(n.type)&&(u=c);let d=u?i:r;p.acquire(t,{until:d,binding:u}),u&&(t.filledBy=a),u||(t.binding=null),t.lastUse={dishId:a.dishId,recipeTaskId:a.recipeTaskId,unitStream:a.unitStream||null,station:a.context?.station||null,feeds:(x.get(e.id)||[]).filter(e=>e.kind!==`maxlag`).map(e=>e.to)},n.again||e.boundTools.push({instance:t,soil:n.soil,binding:u,reserved:!!u,type:n.type,returned:l.has(n.type)}),o.push({type:n.type,instanceId:t.id})}let u=L(e),d=new Set((a.tools||[]).map(e=>e.type)),f={};for(let t of p.instances.values())for(let n of t){if(e.task.putBack||!n.binding||!u.has(n.binding)||d.has(n.type)||e.boundTools.some(e=>e.instance===n))continue;if(l.has(n.type)){let t=nn(e);if(t.some(e=>e.status===`pending`&&L(e).has(n.binding))){p.acquire(n,{until:i}),e.boundTools.push({instance:n,soil:`none`,binding:n.binding,reserved:!0,type:n.type,kept:!0,released:!0}),o.push({type:n.type,instanceId:n.id});continue}let r=Math.max(i,...t.filter(e=>e.status!==`pending`&&e.end!==null).map(e=>e.end));p.release(n,r,`none`,{unbind:!0}),e.boundTools.push({instance:n,soil:`none`,binding:null,reserved:!1,type:n.type,returned:!0,released:!0}),o.push({type:n.type,instanceId:n.id});continue}let t=(x.get(e.id)||[]).some(e=>{let t=C.get(e.to);return t&&t.task.kind===`sink`});if(tt.has(n.type)||t){if(tt.has(n.type)&&(f[n.type]=(f[n.type]||0)+1,f[n.type]>nt(a,n.type))){f[n.type]--;continue}p.acquire(n,{until:i,binding:c}),e.boundTools.push({instance:n,soil:`none`,binding:c,reserved:!0,type:n.type,carried:!0}),o.push({type:n.type,instanceId:n.id})}else{let t=[...C.values()].some(t=>t!==e&&t.status===`pending`&&t.task.kind!==`sink`&&L(t).has(n.binding)),s=ou(n.filledBy)||(a.tools||[]).some(e=>e.mode===`reserved`);o.push({type:n.type,instanceId:n.id}),t?p.acquire(n,{until:r}):s?p.release(n,r,n.state===`clean`?`rinse`:`none`,{unbind:!0}):(p.acquire(n,{until:i,binding:c}),n.filledBy=a,e.boundTools.push({instance:n,soil:`none`,binding:c,reserved:!0,type:n.type,carried:!0}))}}return o}function tn(e,t,n,{units:r=null,chunkIndex:a=null,chunkOf:o=null,fixed:s=!1}={}){let l=e.task,u=s?0:ru(t.lastContext,N(l),i.switchMatrix),d=s?n:n+u;r??l.units;let f=l.active||0;r!==null&&l.units>0&&l.timeModel===`per-unit`?f=(l.perUnit||0)*r:r!==null&&l.units>0&&(f*=r/l.units);let p=f/t.speed,_=d+p,y=_+(l.passive||0);for(let t of S.get(e.id)||[])if(t.kind===`stream`){let e=C.get(t.from);if(e&&e.end!==null){let n=le(t,e);_<n&&(_=n,y=_+(l.passive||0))}}let b=en(e,R(e,n).bindings,d,_,y),x=B(l);if(x){let t=st(e,x),r=l.operation===`preheat-oven`?_:V(e,x)?Z:y;for(let n of t)m.handOver(n,{until:r,holder:e.id});let i=t.length?[]:m.freeSlots(x.type,n,x.mode,l.operation===`preheat-oven`?1:x.slots)||[];for(let t of i)m.acquire(x.type,t,{until:r,holder:e.id,mode:x.mode});l.operation===`preheat-oven`&&x.mode&&(e.setsMode=x)}let w=U(l);if(w){let e=h.freeSlot(w,n);e&&h.acquire(e,y)}let T=W(l);if(T){let e=h.freeSlot(T,n);e&&h.acquire(e,_)}for(let n of v(l,d,_-d))g.has(n.place)||g.set(n.place,[]),g.get(n.place).push({start:n.start,end:n.end,participantId:t.id,uuid:a===null?e.id:`${e.id}/c${a}`});e.status=`placed`,e.start=d,e.activeEnd=_,e.end=y,e.participant=t.id,e.ownActive=p,t.freeAt=Math.max(t.freeAt,_),ou(l)&&(te.owner=t.id),t.lastContext=N(l),t.load+=f*(l.tedium||1)+u,F[t.id]=t.load,t.lastItemEnd=_;let D=_t({uuid:a===null?e.id:`${e.id}/c${a}`,taskId:e.id,kind:e.isCleaning?`cleaning`:s&&e.appointmentFor?`appointment`:`work`,participantId:t.id,start:d,end:_,title:l.title,instructions:a===null?l.instructions:gt(l,o.from,o.to),task:l,units:a===null?l.units>1&&l.unitStream?{from:1,to:l.units,of:l.units}:null:{from:o.from,to:o.to,of:l.units},dependencies:(S.get(e.id)||[]).map(e=>e.from),tools:b,passiveUntil:l.passive>0?y:null,urgency:s&&e.appointmentFor?C.get(e.appointmentFor).task.completion.urgency:null,window:s&&e.appointmentFor?{earliest:C.get(e.appointmentFor).end-(C.get(e.appointmentFor).task.completion.early||0),latest:C.get(e.appointmentFor).end+(C.get(e.appointmentFor).task.completion.late||60)}:null,timer:null,setupSeconds:u,waitedFor:e.waited||null});u>0&&(D.setupSeconds=u),D.preemptible=l.preemptible||`never`,s&&e.appointmentFor&&(D.appointmentFor=e.appointmentFor);let O=function(e,t,n,r){let i=null;for(let a of v(e,n,r))for(let n of g.get(a.place)||[])n.participantId===t||n.end>a.start+1e-6||n.end<a.start-60||(!i||n.end>i.until)&&(i={place:a.place,placeName:(e.access.find(e=>e.place===a.place)||{}).name||a.place,participantId:n.participantId,uuid:n.uuid,until:n.end});return i}(l,t.id,d,_-d);if(O){D.after=O;let e=(c.find(e=>e.id===O.participantId)||{}).name||`the others`,t=D.instructions||``;D.instructions=`When ${e} has finished at ${O.placeName}, ${t.charAt(0).toLowerCase()}${t.slice(1)}`}return E.push(D),e.item=D,D}function nn(e){return e.task.batch?(e._siblings||=[...C.values()].filter(t=>t!==e&&t.task.batch&&t.task.dishId===e.task.dishId&&t.task.recipeTaskId===e.task.recipeTaskId),e._siblings):[]}function rn(e){let t=e.task,n=new Set(t.returnsTools||[]),r=(x.get(e.id)||[]).some(e=>{let t=C.get(e.to);return t&&t.task.kind!==`sink`}),i=(x.get(e.id)||[]).some(e=>{let t=C.get(e.to);return t&&t.task.kind===`sink`});for(let t of e.boundTools){let a=t.instance;t.released||(t.reserved||!e.activeReleased)&&(t.reserved&&!n.has(a.type)&&(r||i)?(a.binding===null&&(a.binding=t.binding),a.busyUntil=Math.max(a.busyUntil,e.end),t.soil!==`none`&&a.state===`clean`&&(a.state=t.soil,a.dirtySince=e.end)):p.release(a,t.reserved?e.end:e.activeEnd,t.soil,{unbind:!0}))}}function an(e,t){rn(e),e.setsMode&&m.setMode(e.setsMode.type,e.setsMode.mode),e.isCleaning&&e.cleans&&p.markCleaned(e.cleans,e.activeEnd),e.status=`done`;for(let t of x.get(e.id)||[])if(t.kind===`maxlag`){let n=C.get(t.to);n&&n.status===`pending`&&(n.window=hl(n.window,e.end,t.hold))}}function on(e){for(let t of C.values())t.status===`placed`&&t.end<=e+1e-9?an(t,e):t.status===`placed`&&t.activeEnd<=e+1e-9&&!t.activeReleased&&sn(t)}function sn(e){e.activeReleased=!0;for(let t of e.boundTools)t.reserved||p.release(t.instance,e.activeEnd,t.soil,{unbind:!0})}function K(t){let n=[],r=[...new Set(t.map(e=>e.waitedFor?.type).filter(e=>e&&p.all(e).length))].sort(uu);for(let i of r){let r=p.all(i);if(!r.every(e=>e.binding!==null))continue;let a=r.map(e=>{let t=[...C.values()].find(t=>t.boundTools.some(t=>t.instance===e&&t.binding===e.binding));return`${e.id} from ${t?t.id:e.binding}`}),o=t.filter(e=>e.waitedFor?.type===i).map(e=>e.id);n.push({code:`TOOL_SHORTAGE`,tool:i,count:r.length,tasks:o,message:`Not enough ${i}: the kitchen has ${r.length} and every one holds food that is waiting for a later step (${a.join(`; `)}), while ${o.join(`, `)} still need${o.length===1?`s`:``} one. Add a ${i}${e.dishes.length>1?`, or plan fewer dishes at the same time`:``}.`})}return n}{let e=[...C.values()].filter(e=>e.frozenItem),t=new Map(e.map(e=>[e,e.status]));for(let t of e)t.status=`pending`;let n=[];for(let r of e)n.push({at:r.start,order:2,run:()=>{r.status=t.get(r);let e=r.frozenItem.tools;en(r,e?ot(r,e):R(r,r.start).bindings,r.start,r.activeEnd,r.end)}}),r.activeEnd<=a+1e-9&&n.push({at:r.activeEnd,order:r.activeEnd>r.start?0:3,run:()=>sn(r)}),r.end<=a+1e-9&&n.push({at:r.end,order:r.end>r.start?1:4,run:()=>rn(r)});for(let e of k){let t=/^clean:(.+):(\d+)$/.exec(e.taskId||e.uuid||``);if(!t)continue;T=Math.max(T,Number(t[2]));let r=p.all(t[1].split(`#`)[0]).find(e=>e.id===t[1]);r&&(e.done?n.push({at:e.end,order:1,run:()=>p.markCleaned(r,e.end)}):n.push({at:e.start,order:2,run:()=>{let n=pt(r,null,e.start,t[0]),i=l.get(e.participantId);n.status=`placed`,n.start=e.start,n.activeEnd=n.end=a+Math.max(0,e.remainingActive||0),n.participant=e.participantId,p.acquire(r,{until:n.end}),i&&(i.freeAt=Math.max(i.freeAt,n.activeEnd),i.lastContext=N(n.task))}}))}n.sort((e,t)=>e.at-t.at||e.order-t.order);for(let e of n)e.run()}for(let e of C.values())e.frozenItem&&e.task.passive>0&&ht(e);let q=a,cn=0,ln={};for(;cn++<2e4;){if(on(q),i.cleaning!==`never`){let e=b.wash+(i.switchMatrix?.afterCleaning??30)+120;for(let t of C.values()){if(t.status!==`pending`||t.fixedStart===null||t.fixedStart===void 0||t.fixedStart<=q||t.fixedStart-q>e)continue;let n=L(t);for(let e of t.task.tools||[]){let r=p.all(e.type);if(r.some(e=>e.binding&&n.has(e.binding))||r.filter(e=>e.binding===null&&(e.state===`clean`||it(e,t.task)||e.cleaningScheduled)).length>=Math.max(1,e.qty||1))continue;let i=p.dirtyCandidate(e.type,q);if(!i)continue;let a=pt(i,t.task,q);a.window.LS=Math.min(a.window.LS,t.fixedStart-(a.task.active||0))}}}for(let e of c)e.timers=e.timers.filter(e=>e.firesAt>q);let e=[...C.values()].filter(e=>e.status===`pending`);if(e.length===0)break;let n=[],r=[];for(let t of e){let e=ue(t);if(e!==null){if(e>q+1e-9)r.push(e);else{if(t.readySince===null&&(t.readySince=Math.max(e,q)),t.inputsAt=e,t.task.putBack&&Number.isFinite(t.task.backWithin)&&!Number.isFinite(t.window.LS)&&(t.window={...t.window,LS:e+t.task.backWithin,LF:e+t.task.backWithin+t.window.duration}),t.fixedStart!==null){if(t.fixedStart>q+1e-9){r.push(t.fixedStart);continue}}else if(Number.isFinite(t.window.r)&&t.window.r>q+1e-9&&!de(t,q)){r.push(t.window.r);continue}else if(!t.window.anchored&&!t.isCleaning&&!(i.miseEnPlace&&(ou(t.task)||su(t.task)||cu(t.task)||t.task.putBack))&&Number.isFinite(t.window.LS)&&dt(t)){let e=t.window.LS-(i.floatWindowSeconds??3600);if(e>q+1e-9){r.push(e);continue}}n.push(t)}}}n.sort((e,t)=>ge(he(e),he(t)));let a=new Map;if(n.forEach((e,t)=>{if(!e.task.batch||e.fixedStart!==null)return;let n=`${e.task.dishId}:${e.task.recipeTaskId}`;a.has(n)||a.set(n,[]),a.get(n).push(t)}),a.size){let e=n.slice();for(let t of a.values()){let r=t.map(t=>e[t]).sort((e,t)=>e.task.batch.index-t.task.batch.index);t.forEach((e,t)=>{n[e]=r[t]})}}let s=!1;for(let e of n){let a=e.task;if(e.status!==`pending`)continue;e.waited=e.waitedFor,e.waitedFor=null;let o=(t,n)=>{e.waitedFor={type:t,resource:n,since:e.waited&&e.waited.type===t?e.waited.since:q,beingCleaned:n===`tool`&&p.all(t).some(e=>e.cleaningScheduled)}};if(a.kind===`sink`){let n=a.serveWindow?(a.serveWindow.earliest-t.t0)/1e3:e.inputsAt,r=Math.max(e.inputsAt,n);e.status=`placed`,e.start=r,e.activeEnd=r,e.end=r,e.participant=null,ln[a.dishId]=r;for(let t of S.get(e.id)||[]){let e=C.get(t.from);if(e)for(let t of e.boundTools)t.released||!t.reserved||t.returned||t.instance.binding!==t.binding||(p.release(t.instance,r,t.soil,{unbind:!0}),t.released=!0)}s=!0;continue}if(e.fixedStart!==null){let t=l.get(e.fixedParticipant);if(!t)continue;let n=R(e,q);if(!n.ok&&n.needsCleaning){pt(n.needsCleaning,a,q);continue}if(!n.ok){o(n.missingType,`tool`);continue}if(q>e.fixedStart+1e-9){let n=G(t,q,q+(a.active||0)/t.speed,{soft:a.preemptible===`anywhere`}),i=Math.max(t.freeAt,n&&n.uuid!==e.id?n.end:-Z);if(i>q+1e-9){r.push(i);continue}}tn(e,t,Math.max(q,e.fixedStart),{fixed:!0}),s=!0;continue}let d=B(a);if(d&&!H(e,d,q)){o(d.type,`appliance`),r.push(m.nextFreeTime(d.type,q));continue}let f=U(a);if(f&&!h.freeSlot(f,q)){o(f,`holding`),r.push(h.nextFreeTime(f,q));continue}let g=W(a);if(g&&ct(a,q,e)<1){o(g,`station`),r.push(ft(a,q));continue}let _=a.access?y(a,q):null;if(_){o(_.place,`storage`),r.push(_.retry);continue}let v=ut(e,q);if(v){o(v.type,`tool`),r.push(v.retry);continue}let b=R(e,q);if(!b.ok){b.needsCleaning&&i.cleaning!==`never`&&(pt(b.needsCleaning,a,q),s=!0),o(b.missingType,`tool`),Number.isFinite(b.waitUntil)&&r.push(b.waitUntil);continue}oe();let x=[];for(let t of c){if(t.freeAt>q+1e-9||(t.role===`cleaner`&&!e.isCleaning&&i.cleaning===`dedicated`&&c.some(e=>e.role!==`cleaner`),a.requires&&a.requires.length&&t.caps&&!a.requires.every(e=>t.caps.has(e))))continue;let r=ru(t.lastContext,N(a),i.switchMatrix),o=(a.active||0)/t.speed,s=q+r;if(!u(t,s,s+Math.min(o,i.minChunkSeconds)))continue;let l=G(t,s,s+o,{soft:a.preemptible===`anywhere`});if(l&&(a.preemptible===`never`||!a.preemptible)){l.start-s,i.minChunkSeconds;continue}let d=t.lastContext&&t.lastContext.dish===a.dishId&&a.unitStream&&t.lastContext.station===(a.context?.station||`counter`),f=au({p:t,task:a,setup:r,loads:F,expected:re,policy:i,isCleaning:!!e.isCleaning,continuesChain:d});A.size&&A.get(e.id)===t.id&&(f-=j),!ou(a)&&!e.isCleaning&&ne(t,n)&&(f+=i.measuringOwnerFocus??90),x.push({p:t,cost:f,setup:r,a:o,block:l})}if(x.length===0)continue;if(x.sort((e,t)=>e.cost-t.cost||uu(e.p.id,t.p.id)),ou(a)){let t=P(e,a,x,q);if(t.wait!==void 0){r.push(t.wait);continue}x=t.cands}let w=x.filter(e=>!e.block).slice(0,Math.max(1,Math.min(ct(a,q,e),z(a,b.bindings,q)))),T=a.divisible===`units`&&a.units>1&&w.length>1&&(a.perUnit||0)>0,D=T&&Array.isArray(M[e.id])&&M[e.id].length?M[e.id]:null,O=null;if(D){let e=new Map(w.map(e=>[e.p.id,e]));O=[];for(let t of D){let n=Math.max(1,Math.floor(t.from)),r=Math.min(a.units,Math.floor(t.to));if(r<n)continue;let i=e.get(t.participantId)||w[Math.min(w.length-1,O.length)],o=O[O.length-1];o&&o.cand===i&&o.to+1===n?o.to=r:O.push({from:n,to:r,cand:i})}O.length&&(O[0].from=1,O[O.length-1].to=a.units),O.length===1?(x=[O[0].cand,...x.filter(e=>e!==O[0].cand)],O=null):O.length||(O=null)}if(T&&!D){let t=w[0],r=Number.isFinite(e.window.LS)&&q+t.a>e.window.LS+1e-9,o=n.filter(t=>t!==e&&t.status===`pending`).length<w.length-1,s=Math.max(1,Math.floor((a.active||0)/i.minChunkSeconds)),c=1;if(r?c=Math.min(w.length,s,Math.max(2,Math.ceil(t.a/Math.max(1,e.window.LS-q)))):o&&s>=2&&(c=Math.min(w.length,s,2)),c>1){let e=Math.floor(a.units/c),t=1;O=[];let n=w.slice(0,c).sort((e,t)=>e.setup-t.setup);for(let r=0;r<c;r++){let i=r===c-1?a.units-e*(c-1):e;O.push({from:t,to:t+i-1,cand:n[r]}),t+=i}}}if(O){e.chunks=[];let t=new Map;for(let n=0;n<O.length;n++){let{from:r,to:i,cand:a}=O[n],o=e.start,s=e.end,c=e.activeEnd,l=tn(e,a.p,t.get(a.p.id)??q,{units:i-r+1,chunkIndex:n+1,chunkOf:{from:r,to:i}});t.set(a.p.id,e.activeEnd),e.chunks.push({participant:a.p.id,from:r,to:i,own:e.ownActive,start:e.start,activeEnd:e.activeEnd,end:e.end,item:l}),n>0&&(e.start=Math.min(o,e.start),e.activeEnd=Math.max(c,e.activeEnd),e.end=Math.max(s,e.end))}e.participant=e.chunks[0].participant;for(let t of e.boundTools)t.returned&&t.instance.binding===null&&(t.instance.busyUntil=Math.max(t.instance.busyUntil,e.end));s=!0,a.passive>0&&ht(e);continue}let k=x[0];if(k.block&&a.preemptible&&a.preemptible!==`never`){let t=Math.max(0,k.block.start-(q+k.setup));if(t<30)continue;let n=k.p,r=k.a,i=Math.min(1,t/r),o=a.units>1?Math.floor(a.units*i):null;if(o!==null&&(o<1||fe(e,n,q,k.setup)>1e-9))continue;let c=tn(e,n,q,o===null?{}:{units:o,chunkIndex:1,chunkOf:{from:1,to:o}});o===null&&(c.end=k.block.start,e.activeEnd=k.block.start);let l=o===null?null:a.units-o,u=o===null?r-t:(a.perUnit||0)*l/n.speed,d=k.block.end+(a.resumeCost||20);for(let e;e=G(n,d,d+u,{soft:a.preemptible===`anywhere`});)d=e.end+(a.resumeCost||20);let f=_t({uuid:`${e.id}/c2`,taskId:e.id,kind:`resume`,participantId:n.id,start:d,end:d+u,title:a.title,instructions:o===null?a.instructions:gt(a,o+1,a.units),task:a,units:o===null?null:{from:o+1,to:a.units,of:a.units},dependencies:(S.get(e.id)||[]).map(e=>e.from)});E.push(f),e.activeEnd=d+u,e.ownActive=o===null?r:(e.ownActive||0)+u,e.end=e.activeEnd+(a.passive||0),n.freeAt=e.activeEnd,n.load+=u,F[n.id]=n.load,s=!0,a.passive>0&&ht(e)}else{if(!k.block&&i.fillStretchedSteps!==!1){let t=pe(e,k,q);if(t){tn(t,k.p,q),s=!0;continue}}tn(e,k.p,q),s=!0,a.passive>0&&ht(e)}}if(i.endOfSessionCleaning&&i.cleaning!==`deferred`)for(let e of c){if(e.freeAt>q+1e-9||e.role===`spectator`||i.cleaning===`dedicated`&&e.role!==`cleaner`&&c.some(e=>e.role===`cleaner`&&e.freeAt<=q+1e-9)||n.some(e=>e.status===`pending`))continue;let t=p.dirtyInstances().filter(e=>e.binding===null&&e.busyUntil<=q&&!e.cleaningScheduled);if(t.length===0)continue;t.sort((e,t)=>e.dirtySince-t.dirtySince||uu(e.id,t.id));let r=t[0],a=i.switchMatrix,o=b[r.state===`wash`?`wash`:`rinse`]/e.speed+a.any+(a.otherStation??30)+a.afterCleaning;if(G(e,q,q+o)||h.has(`sink`)&&!h.freeSlot(`sink`,q))continue;let l=pt(r,null,q);l.window.LS=q+14400,tn(l,e,q),s=!0}let f=Z;for(let e of C.values())e.status===`placed`&&(e.activeEnd>q+1e-9&&(f=Math.min(f,e.activeEnd)),e.end>q+1e-9&&(f=Math.min(f,e.end)));for(let e of r)e>q+1e-9&&(f=Math.min(f,e));for(let e of C.values()){if(e.status!==`pending`)continue;let t=ue(e);t!==null&&t>q+1e-9&&(f=Math.min(f,t))}for(let e of c){e.freeAt>q+1e-9&&(f=Math.min(f,e.freeAt));for(let t of e.blocked)t.start>q+1e-9&&(f=Math.min(f,t.start)),t.end>q+1e-9&&(f=Math.min(f,t.end));let t=d(e,q);t>q+1e-9&&(f=Math.min(f,t))}for(let e of n)if(e.status===`pending`&&e.waitedFor){let t=e.waitedFor.type;f=Math.min(f,p.nextFreeTime(t,q),m.nextFreeTime(t,q),h.nextFreeTime(t,q))}if(!s&&f===Z){let e=[...C.values()].filter(e=>e.status===`pending`),t=e.map(e=>e.id),n=e.slice(0,20).map(e=>{let t=(S.get(e.id)||[]).map(e=>C.get(e.from)).filter(e=>e&&e.status!==`done`).map(e=>e.id),n=e.waitedFor?.type;return`${e.id}: ${t.length?`waits for `+t.join(`, `):n?`no free `+n:`ready but unassignable`}`});o.push(...K(e)),o.push({code:`DEADLOCK`,message:`Could not schedule ${t.length} task(s). ${n.join(`; `)}${t.length>6?`; …`:``}`,tasks:t});break}if(f===Z){if(!s)break}else f>q?q=f:s||(q=f+1)}for(let e of C.values())if(e.status===`done`||e.status===`placed`){let t=e.item?.waitedFor;if(t&&e.participant){let n=l.get(e.participant),r=t.since,i=Math.max(r,un(n,e.item.start)),a=e.item.start-(e.item.setupSeconds||0);a-i>=60&&E.push(_t({uuid:`${e.id}@blocked`,taskId:e.id,kind:`blocked`,participantId:n.id,start:i,end:a,title:`Waiting for ${t.type}`,instructions:`Waiting for a ${t.beingCleaned?`clean`:`free`} ${t.type} before: ${e.task.title}`,task:e.task,waitedFor:{type:t.type,resource:t.resource||`tool`}}))}}function un(e,t){let n=a;for(let r of E)r.participantId===e.id&&r.kind!==`blocked`&&r.end<=t+1e-9&&(n=Math.max(n,r.end));return n}for(let e of C.values())if(e.item)for(let t of S.get(e.id)||[]){let n=C.get(t.from);if(!n||!n.task||n.task.kind===`sink`)continue;let r=(n.task.outputs||[]).map(e=>e.id),i=(e.task.inputs||[]).filter(e=>r.includes(e.ref)).map(e=>e.ref);for(let t of i)n.participant&&n.participant!==e.participant&&(e.item.inputsFrom.push({outputId:t,participantId:n.participant,byTime:n.end}),n.item&&n.item.outputsTo.push({outputId:t,participantId:e.participant,byTime:n.end}))}let dn=[...C.values()].every(e=>e.status!==`pending`);return{items:E,participants:c,loads:F,expected:re,diagnostics:o,dishes:e.dishes.map(e=>{let t=S.get(e.sinkId)||[],n=t.filter(e=>e.kind===`maxlag`),r=(n.length?n:t).map(e=>C.get(e.from)).filter(Boolean).map(e=>e.end).filter(e=>e!==null);return{dishId:e.id,plannedServeRel:ln[e.id]??null,spread:r.length?Math.max(...r)-Math.min(...r):0,lastFinishRel:r.length?Math.max(...r):null}}),done:dn,runtime:C,log:s}}function fu(e,t,n){return e.taskId===t.taskId||e.taskId.split(`#`)[0]===t.taskId.split(`#`)[0]||n.has(`${e.taskId}>${t.taskId}`)||n.has(`${t.taskId}>${e.taskId}`)}function pu(e,t,{minPassive:n=180}={}){let r=[],i=new Map;for(let t of e.lanes){let e=t.items.filter(e=>e.kind!==`idle`&&e.kind!==`blocked`).slice().sort((e,t)=>e.start-t.start);i.set(t.participantId,e);for(let n=1;n<e.length;n++){let i=e[n-1],a=e[n];a.start<i.end-1&&!(i.kind===`check`&&a.preemptible===`anywhere`||a.kind===`check`&&i.preemptible===`anywhere`)&&r.push(`lane ${t.participantId}: '${i.uuid}' and '${a.uuid}' overlap`)}for(let t of e)t.end>=t.start||r.push(`item ${t.uuid} ends before it starts`)}let a=new Map;for(let t of e.lanes)for(let e of t.items)for(let t of e.tools||[])a.has(t.instanceId)||a.set(t.instanceId,[]),a.get(t.instanceId).push(e);let o=new Set((t?t.edges:[]).filter(e=>e.kind===`stream`).map(e=>`${e.from}>${e.to}`));for(let[e,t]of a){t.sort((e,t)=>e.start-t.start);for(let n=1;n<t.length;n++){let i=t[n-1],a=t[n],s=fu(i,a,o);(i.status!==`done`||a.status!==`done`)&&!s&&i.participantId!==a.participantId&&a.start<i.end-1&&r.push(`tool ${e} used by '${i.uuid}' and '${a.uuid}' at the same time`)}}if(t){let n=new Map;for(let t of e.lanes)for(let e of t.items)if(e.kind===`work`||e.kind===`resume`||e.kind===`appointment`&&!String(e.uuid).endsWith(`@done`)){let t=n.get(e.taskId);t?(t.start=Math.min(t.start,e.start),t.end=Math.max(t.end,e.passiveUntil||e.end)):n.set(e.taskId,{start:e.start,end:e.passiveUntil||e.end})}for(let e of t.edges){if(e.kind!==`fs`&&e.kind!==`maxlag`)continue;let i=n.get(e.from),a=n.get(e.to);if(!i||!a)continue;let o=(t.tasks[e.from]?.completion?.early||0)*1e3;a.start<i.end-o-1e3&&r.push(`precedence: '${e.to}' starts before '${e.from}' ends`)}}if(t){let i=new Map,a=new Set,o=new Set;for(let t of e.lanes)for(let e of t.items)e.kind===`appointment`&&i.set(e.taskId,(i.get(e.taskId)||0)+1),o.add(e.taskId),e.status!==`done`&&e.status!==`started`&&a.add(e.taskId);for(let s of Object.values(t.tasks))if(s.completion&&s.passive>=(n||180)&&s.completion.urgency!==`relaxed`){let n=i.get(s.id)||0,c=t.edges.filter(e=>e.from===s.id&&e.kind===`fs`);if(o.has(s.id)&&!a.has(s.id)&&c.some(e=>o.has(e.to))&&c.every(e=>!o.has(e.to)||!a.has(e.to)))continue;n+ +!!c.some(e=>i.get(e.to))===0&&!e.diagnostics.some(e=>e.code===`NO_APPOINTMENT_HOLDER`&&e.task===s.id)&&r.push(`task ${s.id} has a ${s.completion.urgency} completion but no appointment`)}}return r}var mu=1/0,hu=new Set([`work`,`cleaning`,`resume`,`appointment`,`check`]),gu=Object.freeze({late:10,violation:1e3});function _u(e){let t=e.filter(e=>e[1]>e[0]).sort((e,t)=>e[0]-t[0]),n=[];for(let[e,r]of t){let t=n[n.length-1];t&&e<=t[1]?t[1]=Math.max(t[1],r):n.push([e,r])}return n}function ed(e,t,n){let r=0;for(let[i,a]of e){let e=Math.max(i,t),o=Math.min(a,n);o>e&&(r+=o-e)}return r}function td(e,t,n,r,i={}){let a={...gu,...r.weights||{}},o=n.t0??0,s=i.now??0,c=(e.participants||[]).filter(e=>e.role!==`spectator`),l=(e.items||[]).filter(e=>e.participantId),u=new Map(c.map(e=>[e.id,[]]));for(let e of l)u.has(e.participantId)&&hu.has(e.kind)&&u.get(e.participantId).push(e);for(let e of u.values())e.sort((e,t)=>e.start-t.start||e.end-t.end);let d=e=>e.kind===`cleaning`?1.5:t.tasks[e.taskId]?.tedium??1,f=new Map(c.map(e=>[e.id,e.speed||1])),p=e=>{let n=e.end-e.start,r=t.tasks[e.taskId];if(!r||e.kind===`cleaning`||e.kind===`appointment`||e.kind===`check`)return n;let i=r.active||0;return e.units&&r.units>0&&(i=r.timeModel===`per-unit`&&r.perUnit?r.perUnit*(e.units.to-e.units.from+1):i*(e.units.to-e.units.from+1)/r.units),Math.min(n,i/(f.get(e.participantId)||1))},m=l.filter(e=>e.kind!==`blocked`).map(e=>e.start),h=l.filter(e=>e.kind!==`blocked`).map(e=>e.end),g=m.length?Math.min(...m):s,_=h.length?Math.max(...h):s,v={},y=0;for(let e of c){let t=0;for(let n of u.get(e.id))t+=p(n)*d(n)+(n.setupSeconds||0);v[e.id]=t/60,y+=t/60}let b={},x=0;for(let e of c){let t=e.avail||[[-mu,mu]],n=0;for(let[e,r]of t)n+=Math.max(0,Math.min(r,_)-Math.max(e,g));b[e.id]=n/60,x+=(e.targetShare??1)*b[e.id]}let S=0,C={};for(let e of c){let t=x>0?(e.targetShare??1)*b[e.id]/x*y:y/Math.max(1,c.length);if(C[e.id]=t,t<=0)continue;let n=v[e.id]/t;S+=Math.max(0,n-1)**2+Math.max(0,1-n)**2}let w=r.maxIdleStretchSeconds??480,T=new Map(c.map(e=>[e.id,_u(u.get(e.id).map(e=>[e.start,e.end]))])),E=0;for(let e of c){let t=_u(c.filter(t=>t.id!==e.id).flatMap(e=>T.get(e.id))),n=T.get(e.id),r=[],i=g;for(let[e,t]of n)e>i&&r.push([i,e]),i=Math.max(i,t);_>i&&r.push([i,_]);for(let[e,n]of r){let r=ed(t,e,n);r>w&&(E+=((r-w)/60)**2)}}let D=0,O=0;for(let e of c){let t=u.get(e.id);for(let e=0;e<t.length;e++)O+=(t[e].setupSeconds||0)/60,e>0&&!iu(t[e-1].context,t[e].context)&&D++}let k=D+O,A=r.leadSeconds??30,j=0;for(let e of c){let t=u.get(e.id);for(let e=0;e<t.length;e++){let n=t[e];if(n.kind!==`appointment`)continue;let r=t.slice(0,e).filter(e=>e.end<=n.start+1e-9).pop();r&&n.start-r.end<A&&j++,t.some(e=>e.kind===`resume`&&e.start>=n.end-1e-9&&t.some(t=>t!==e&&t.taskId===e.taskId&&t.end<=n.start+1e-9))&&j++}}j+=(e.diagnostics||[]).filter(e=>e.code===`NO_APPOINTMENT_HOLDER`).length;let M=r.slackBufferMinSeconds??120,ee=0;if(e.runtime)for(let t of e.runtime.values())!t.isCleaning&&t.task&&t.task.kind!==`sink`&&t.end!==null&&t.end!==void 0&&Number.isFinite(t.window?.LF)&&(ee+=Math.min(M,Math.max(0,t.end-t.window.LF))/60);let N=h.length?(_-g)/60:0,te=0,P=i.previousPlan;if(P&&Array.isArray(P.lanes)){let e=r.stabilityHorizonSeconds??900,t=o+s*1e3,n=new Map;for(let r of P.lanes)for(let i of r.items||[])!hu.has(i.kind)||i.kind===`check`||i.status!==`planned`&&i.status!==`paused`||i.start<t||i.start>t+e*1e3||n.set(i.uuid,{participantId:i.participantId,startRel:(i.start-o)/1e3});for(let e of l){let t=n.get(e.uuid);t&&(t.participantId!==e.participantId||Math.abs(t.startRel-e.start)>120)&&te++}}let ne=0;for(let n of t.dishes||[]){let t=(e.dishes||[]).find(e=>e.dishId===n.id),r=(n.serveTime+(n.lateTolerance||0)-o)/1e3;!t||t.plannedServeRel===null||t.plannedServeRel===void 0?ne+=3600:ne+=Math.max(0,t.plannedServeRel-r)}let F=0;if(e.runtime)for(let n of(t.dishes||[]).filter(e=>e.fresh)){let r=(e.dishes||[]).find(e=>e.dishId===n.id);if(r&&r.plannedServeRel!==null&&r.plannedServeRel!==void 0)for(let i of t.edges||[]){if(i.to!==n.sinkId||i.kind!==`maxlag`||!Number.isFinite(i.hold))continue;let t=e.runtime.get(i.from);t&&t.end!==null&&t.end!==void 0&&(F+=Math.max(0,r.plannedServeRel-t.end-i.hold)/60)}}let re=0;if(e.runtime)for(let t of e.runtime.values())t.status===`pending`&&!t.isCleaning&&re++;else e.done===!1&&re++;re+=(e.diagnostics||[]).filter(e=>e.code===`DEADLOCK`).length,re+=i.extraViolations||0;let I={fair:nd(S),idle:nd(E),switch:nd(k),interrupt:j,robust:nd(ee),span:nd(N),stable:te,fresh:nd(F),late:nd(ne),violations:re},ie={fair:a.fair*I.fair,idle:a.idle*I.idle,switch:a.switch*I.switch,interrupt:a.interrupt*I.interrupt,robust:a.robust*I.robust,span:a.span*I.span,stable:a.stable*I.stable,fresh:(a.fresh??0)*I.fresh,late:a.late*I.late,violations:a.violation*I.violations};return{total:nd(Object.values(ie).reduce((e,t)=>e+t,0)),terms:I,weighted:ie,loads:v,expected:C}}function nd(e){return Math.round(e*1e3)/1e3}var rd=1/0;function id(e){return`${e.dishId}:${e.recipeTaskId||e.id}`}function ad(e){return e.batch?e.batch.index:0}function od(e,t){return e<t?-1:+(e>t)}function sd(e){let t=e.tasks,n=e.edges.filter(e=>e.kind===`stream`&&t[e.from]&&t[e.to]);if(!n.length)return[];let r=new Map,i=e=>{let n=t[e],i=id(n);return r.has(i)||r.set(i,{key:i,dishId:n.dishId,recipeTaskId:n.recipeTaskId||n.id,title:n.title,unitStream:n.unitStream,instances:new Set,succ:new Set,pred:new Set}),r.get(i).instances.add(e),r.get(i)};for(let e of n){let t=i(e.from),n=i(e.to);t!==n&&(t.succ.add(n.key),n.pred.add(t.key))}let a=e=>{let n=[...e.instances].sort((e,n)=>ad(t[e])-ad(t[n])||od(e,n)),r={},i=1;for(let e of n){let n=Math.max(1,t[e].units||1);r[e]={from:i,to:i+n-1},i+=n}let a=t[n[0]],o=Math.max(...n.map(e=>t[e].perUnit||(t[e].timeModel===`per-unit`&&t[e].units?(t[e].active||0)/t[e].units:0))),s=[];for(let e of n)for(let n of t[e].tools||[])s.some(e=>e.type===n.type)||s.push({type:n.type,qty:Math.max(1,n.qty||1),mode:n.mode||`active`});return{key:e.key,dishId:e.dishId,recipeTaskId:e.recipeTaskId,title:a.title,unitStream:e.unitStream,perUnit:o,units:i-1,divisible:a.divisible||`none`,tools:s,instances:n,ranges:r,batched:n.length>1}},o=[],s=new Set,c=[...r.values()].filter(e=>e.pred.size===0).sort((e,t)=>od(e.key,t.key)),l=e=>{let t=[e];s.add(e.key);let n=e;for(;n.succ.size===1;){let e=r.get([...n.succ][0]);if(s.has(e.key)||e.pred.size!==1)break;t.push(e),s.add(e.key),n=e}return t},u=n=>{let r=n.map((e,t)=>({index:t,...a(e)})),i=new Set(r.flatMap(e=>e.instances)),o=r[r.length-1],s=[];for(let n of e.edges)n.kind===`fs`&&o.instances.includes(n.from)&&!i.has(n.to)&&(s.some(e=>e.id===n.to)||s.push(t[n.to]));s.sort((e,t)=>ad(e)-ad(t)||od(e.id,t.id));let c=e.buffers.filter(e=>i.has(e.from)&&i.has(e.to)),l=Math.max(...r.map(e=>e.units));return{id:`${r[0].dishId}:${r[0].unitStream||`units`}:${r[0].recipeTaskId}`,dishId:r[0].dishId,stream:r[0].unitStream||null,units:l,stages:r,buffers:c,sinks:s,firstIds:r[0].instances,lastIds:o.instances}};for(let e of c)o.push(u(l(e)));for(let e of[...r.values()].sort((e,t)=>od(e.key,t.key)))s.has(e.key)||o.push(u(l(e)));return o}function cd(e,t,n){if(!n||t===n)return 0;let r=new Map;for(let t of e.edges)t.kind===`fs`&&(r.has(t.from)||r.set(t.from,[]),r.get(t.from).push(t.to));let i=new Map([[t,0]]),a=[t];for(;a.length;){let t=a.shift();for(let n of r.get(t)||[]){let r=e.tasks[n],o=i.get(t)+(r?(r.active||0)+(r.passive||0):0);(!i.has(n)||o<i.get(n))&&(i.set(n,o),a.push(n))}}return i.has(n)?i.get(n):0}function ld(e,t,n,r={}){let i=n.inventory||{},a=e.stages.reduce((e,t)=>e+t.perUnit,0),o=r.cycle??a,s=null,c=new Map;for(let t of e.sinks||[]){let e=id(t);c.has(e)||c.set(e,[]),c.get(e).push(t)}for(let[,e]of c){let t=e[0];if(!t.appliance)continue;let n=(i.appliances||[]).find(e=>e.type===t.appliance.type),r=n?Math.max(1,Number(n.slots)||1):Math.max(1,t.appliance.slots||1),a=Math.max(1,Math.floor(r/Math.max(1,t.appliance.slots||1))),o=(t.active||0)+(t.passive||0),c=Math.max(1,t.units||1),l=o>0?a*c/o:rd,u={type:t.appliance.type,taskId:t.id,recipeTaskId:t.recipeTaskId,concurrent:a,unitsPerLoad:c,duration:o,loads:e.length,rate:l};(!s||u.rate<s.rate)&&(s=u)}let l=[],u=new Set;for(let n of e.buffers||[]){if(!n.carrier||u.has(n.carrier))continue;u.add(n.carrier);let r=e.stages.findIndex(e=>e.instances.includes(n.from)),i=e.stages.slice(Math.max(0,r)).reduce((e,t)=>e+t.perUnit,0),c=a>0?i/a:1,d=Math.max(1,n.capPerCarrier||1),f=Math.max(1,n.carriers||1),p=d*o*c,m=s?Math.max(1,Math.ceil(s.unitsPerLoad/d)):1,h=(Math.min(m,f)-1)*p,g=s?s.duration:0,_=n.releaseTask?cd(t,s?s.taskId:n.to,n.releaseTask):null,v=_===null?rd:h+g+_,y=p+v;l.push({type:n.carrier,carriers:f,cap:d,capacity:f*d,releaseTask:n.releaseTask,fillSeconds:p,waitSeconds:h,sinkSeconds:g,releaseSeconds:_,restSeconds:v,cycleSeconds:y,rate:Number.isFinite(y)?f*d/y:0})}l.sort((e,t)=>e.rate-t.rate||od(e.type,t.type));let d=l[0]||null,f=null;if(r.windows){let t=Math.min(...e.firstIds.map(e=>r.windows[e]?.ES??rd)),n=Math.min(...e.lastIds.map(e=>r.windows[e]?.LF??rd));Number.isFinite(t)&&Number.isFinite(n)&&n>t&&(f={earliest:t,latest:n,required:e.units/(n-t)})}let p=rd,m=null;s&&s.rate<p&&(p=s.rate,m=`oven`),d&&d.rate<p&&(p=d.rate,m=`carrier`);let h=d?d.capacity:rd;return{rate:p,binding:m,bufferUnits:h,bindsChain:h<e.units,oven:s,carrier:d,carriers:l,serve:f,loads:s?s.loads:0,unitsPerLoad:s?s.unitsPerLoad:null,unitsPerRound:s?s.unitsPerLoad*s.concurrent:null,sinkSeconds:s?s.duration:0,cycle:o}}function ud(e,t,{units:n=e.units,buffer:r=null}={}){let i=Math.max(1,n),a=t.cycle,o=t.fillLatency,s=Array(i),c=0,l=-a,u=r&&Number.isFinite(r.capacity)&&r.capacity<i?r:null;for(let e=0;e<i;e++){let t=l+a;if(u){let n=Math.floor(e/u.cap);if(n>=u.carriers){let e=s[(n-u.carriers+1)*u.cap-1]+u.restSeconds;e>t&&(c+=e-t,t=e)}}s[e]=t+o,l=t}let d=s[i-1];return{finish:d,blocked:c,cycleEffective:d/i,exits:s}}function dd(e,t,n=e.units){let r=Math.max(1,n),i=t.groups.map(t=>t.reduce((t,n)=>t+e.stages[n].perUnit,0)),a=Array(r).fill(0),o=0,s=0;for(let e=0;e<t.groups.length;e++){let n=Math.max(1,t.replicas[e]),c=Array(n).fill(-rd),l=Array(n).fill(null),u=Array(n).fill(0),d=Array(r);for(let t=0;t<r;t++){let r=t%n,o=Math.max(a[t],c[r]===-rd?a[t]:c[r]);l[r]===null&&(l[r]=o),d[t]=o+i[e],c[r]=d[t],u[r]+=i[e]}for(let e=0;e<n;e++)l[e]!==null&&(o+=Math.max(0,c[e]-l[e]-u[e]));s=Math.max(s,d[r-1]),a=d}return{cost:s+o,span:s,idle:o}}function fd(e,t,n,r,i){if(!Number.isFinite(r))return!0;if(n+t.finish>r+1e-6)return!1;if(i&&i.unitsPerLoad&&i.sinkSeconds>0){let e=t.exits.length,a=i.unitsPerRound||i.unitsPerLoad,o=Math.ceil(e/a);for(let s=a;s<=e;s+=a){let e=o-Math.ceil(s/a);if(n+t.exits[s-1]>r-e*i.sinkSeconds+1e-6)return!1}}return!0}function pd(e){return e.slice().sort((e,t)=>t.feasible-e.feasible||e.cost-t.cost||e.cycleEffective-t.cycleEffective||e.workforce-t.workforce||e.balance-t.balance||e.handoffs-t.handoffs||e.fillLatency-t.fillLatency||od(e.organisation,t.organisation)||od(JSON.stringify(e.groups),JSON.stringify(t.groups)))}function md(e,t,n,r,i,a={}){let o=Math.max(1,Math.floor(t)||1),s=r.inventory||{},c=a.windows||null;c||=ml(n,r.t0??r.now??r.startTime??Math.min(...n.dishes.map(e=>e.serveTime))-216e5,{slackBuffer:i?.slackBufferMinSeconds||0}).windows;let l=e=>{let t=e.map(e=>c[e]?.LF??rd).filter(Number.isFinite);return t.length?Math.max(...t):rd},u=a.start??(e=>Math.max(0,Math.max(...e.map(e=>c[e]?.ES??0))))(e.firstIds),d=a.deadline??l(e.lastIds),f=e.units,p=function(e,t,n){let r=e.stages.length,i=e.stages.map(e=>e.perUnit),a=e.stages.map(e=>function(e,t){let n=rd;for(let r of e.tools||[]){let e=(t?.tools||[]).find(e=>e.type===r.type),i=e?Math.max(0,Number(e.count)||0):1;n=Math.min(n,Math.max(1,Math.floor(i/r.qty)))}return n}(e,n)),o=[],s=[],c=(e,t)=>{if(e===r)s.push(t.map(e=>e.slice()));else for(let n=e+1;n<=r;n++)t.push([...Array(n-e).keys()].map(t=>e+t)),c(n,t),t.pop()};c(0,[]);for(let e of s){if(e.length>t)continue;let n=e.map(e=>e.reduce((e,t)=>e+i[t],0)),r=e.map(e=>Math.min(t,...e.map(e=>a[e]))),s=[],c=(t,i)=>{if(t===e.length){let t=s.slice(),r=Math.max(...n.map((e,n)=>e/t[n])),i=n.map((e,n)=>e/t[n]),a=e.length===1?`cell`:t.every(e=>e===1)?`pipeline`:`hybrid`;o.push({organisation:a,groups:e.map(e=>e.slice()),replicas:t,workforce:t.reduce((e,t)=>e+t,0),cycle:r,fillLatency:n.reduce((e,t)=>e+t,0),handoffs:e.length-1,balance:Math.max(...i)-Math.min(...i),loads:i})}else for(let n=1;n<=Math.min(r[t],i-(e.length-t-1));n++)s.push(n),c(t+1,i-n),s.pop()};c(0,t)}return o}(e,o,s),m=ld(e,n,r,{cycle:Math.min(...p.map(e=>e.cycle)),windows:c}),h=m.bindsChain?m.carrier:null,g=pd(p.map(t=>{let n=ud(e,t,{units:f,buffer:h}),r=dd(e,t,f);return{...t,finish:n.finish,blocked:n.blocked,cycleEffective:n.cycleEffective,cost:r.cost+n.blocked,idle:r.idle,feasible:fd(t,n,u,d,m)}})),_=m.bindsChain?Math.max(1,m.bufferUnits):f,v=Math.ceil(f/_),y=[],b=u;for(let t=0;t<v;t++){let r=t*_+1,i=Math.min(f,(t+1)*_),o=e.stages[e.stages.length-1].instances.filter(t=>{let n=e.stages[e.stages.length-1].ranges[t];return n.from<=i&&n.to>=r}),s=f-i,c=m.unitsPerLoad?Math.ceil(s/(m.unitsPerRound||m.unitsPerLoad)):0,u=a.deadline===void 0&&(n.sequences||[]).some(t=>(e.sinks||[]).some(e=>e.id===t.from)),d=(a.deadline===void 0?l(o.length?o:e.lastIds):a.deadline)-(u?0:c*m.sinkSeconds),h=b,g=pd(p.map(t=>{let n=ud(e,t,{units:i-r+1,buffer:null}),a=dd(e,t,i-r+1);return{...t,finish:n.finish,blocked:0,cycleEffective:n.cycleEffective,cost:a.cost,idle:a.idle,feasible:fd(t,n,h,d,m)}})),v=g[0],x=h+v.finish;y.push({index:t,units:{from:r,to:i},start:h,deadline:d,finish:x,slack:d-x,workforce:v.workforce,organisation:v.organisation,groups:v.groups,replicas:v.replicas,cycle:v.cycle,feasible:v.feasible,candidate:v,ranked:g}),b=x+(m.carrier&&Number.isFinite(m.carrier.restSeconds)?m.carrier.restSeconds:0)}let x=y.reduce((e,t)=>t.slack<e.slack?t:e,y[0]).candidate;return{chainId:e.id,dishId:e.dishId,stream:e.stream,units:f,k:o,start:u,deadline:d,organisation:x.organisation,groups:x.groups,replicas:x.replicas,cycle:x.cycle,finish:x.finish,fillLatency:x.fillLatency,handoffs:x.handoffs,balance:x.balance,workforce:Math.max(...y.map(e=>e.workforce)),candidates:g,sink:m,perBurst:y,hints:{chainId:e.id,chain:e,bursts:y.map(e=>({index:e.index,units:e.units,groups:e.groups,replicas:e.replicas,workforce:e.workforce}))}}}function hd(e,{rank:t=0,workforceDelta:n=0}={}){let r=e.perBurst.map(r=>{let i=r.candidate;if(t>0&&(i=r.ranked[Math.min(t,r.ranked.length-1)]||i),n!==0){let t=Math.max(1,Math.min(e.k,r.workforce+n));i=r.ranked.find(e=>e.workforce===t)||i}return{index:r.index,units:r.units,groups:i.groups,replicas:i.replicas,workforce:i.workforce}});return{...e.hints,bursts:r}}function gd(e,t,n){let r={},i={},a={},o=(n||[]).slice();if(!o.length)return{preferAssignments:r,chunkPlan:i,stageGroups:a};let s=Object.fromEntries(o.map(e=>[e,0])),c=(e,t)=>{a[e]||(a[e]=[]),a[e].includes(t)||a[e].push(t)};for(let e of t||[]){let t=e.hints||e,n=t.chain;if(!n)continue;let a=n.stages.find(e=>e.batched)||null;for(let e of t.bursts||[]){let t=new Set;for(let l=0;l<e.groups.length;l++){let u=e.groups[l],d=e.replicas[l],f=u.reduce((e,t)=>e+n.stages[t].perUnit,0)*(e.units.to-e.units.from+1),p=[],m=o.filter(e=>!t.has(e)).sort((e,t)=>s[e]-s[t]||o.indexOf(e)-o.indexOf(t));for(let e=0;e<d;e++){let n=m[e%m.length];p.push(n),t.add(n),s[n]+=f/d}for(let t of u){let o=n.stages[t],s=o.instances.filter(t=>{let n=o.ranges[t];return n.from<=e.units.to&&n.to>=e.units.from});if(o.batched)s.forEach((e,t)=>{let n=p[t%p.length];r[e]=n,i[e]=[{from:1,to:o.ranges[e].to-o.ranges[e].from+1,participantId:n}],c(n,e)});else{let t=s[0];if(!t)continue;let n=o.ranges[t].from-1,r=[];if(a)a.instances.map(e=>a.ranges[e]).filter(t=>t.from<=e.units.to&&t.to>=e.units.from).forEach((t,n)=>r.push({from:Math.max(t.from,e.units.from),to:Math.min(t.to,e.units.to),participantId:p[n%p.length]}));else{let t=e.units.to-e.units.from+1,n=Math.floor(t/p.length),i=e.units.from;p.forEach((t,a)=>{let o=a===p.length-1?e.units.to-i+1:n;o>0&&r.push({from:i,to:i+o-1,participantId:t}),i+=o})}i[t]||(i[t]=[]);for(let e of r)i[t].push({from:e.from-n,to:e.to-n,participantId:e.participantId});for(let e of p)c(e,t)}}}}}for(let[e,t]of Object.entries(i)){t.sort((e,t)=>e.from-t.from);let n=[];for(let e of t){let t=n[n.length-1];t&&t.participantId===e.participantId&&t.to+1>=e.from?t.to=Math.max(t.to,e.to):n.push({...e})}i[e]=n,n.length===1&&!r[e]&&(r[e]=n[0].participantId)}return{preferAssignments:r,chunkPlan:i,stageGroups:a}}var _d=new Set([`work`,`resume`]),ef=[120,300,600,1200];function tf(e,t){return e<t?-1:+(e>t)}function nf(e,t){return t.length?t[Math.floor(e()*t.length)%t.length]:void 0}function rf(e=!1){return{useHints:e,priorityOffsets:{},preferAssignments:{},chunkPlan:{},chainChoice:{}}}function af(e,t){let{r:n,graph:r,result:i,windows:a,cooks:o,balances:s,descendants:c}=t,l={useHints:e.useHints,priorityOffsets:{...e.priorityOffsets},preferAssignments:{...e.preferAssignments},chunkPlan:{...e.chunkPlan},chainChoice:Object.fromEntries(Object.entries(e.chainChoice).map(([e,t])=>[e,{...t}]))},u=1+Math.floor(n()*7),d=e=>i.items.filter(t=>t.participantId===e&&_d.has(t.kind)&&r.tasks[t.taskId]&&!t.urgency).sort((e,t)=>e.start-t.start),f=e=>i.loads?.[e]||0;switch(u){case 1:{if(o.length<2)return null;let e=o.slice().sort((e,t)=>f(t)-f(e)||tf(e,t)),t=e[0],r=e[e.length-1],i=nf(n,d(t));if(!i)return null;l.preferAssignments[i.taskId]=r;let a=nf(n,d(r));return a&&n()<.5&&(l.preferAssignments[a.taskId]=t),l}case 2:{let e=nf(n,r.order.filter(e=>r.tasks[e].kind!==`sink`&&a[e]&&!a[e].anchored&&Number.isFinite(a[e].LS)));if(!e)return null;let t=nf(n,ef)*(n()<.5?-1:1);return l.priorityOffsets[e]=(l.priorityOffsets[e]||0)+t,l}case 3:{let e=nf(n,r.order.filter(e=>{let t=r.tasks[e];return t.divisible===`units`&&t.units>1&&(t.perUnit||0)>0}));if(!e)return null;let t=r.tasks[e],a=i.items.filter(t=>t.taskId===e&&_d.has(t.kind)).length||1,s=nf(n,[1,2,3].filter(e=>e!==a&&e<=Math.max(1,o.length)));if(!s)return null;let c=Math.floor(t.units/s),u=[],d=1;for(let e=0;e<s;e++){let n=e===s-1?t.units-d+1:c;n>0&&u.push({from:d,to:d+n-1}),d+=n}return l.chunkPlan[e]=u,l}case 4:{let e=nf(n,s||[]);if(!e)return null;let t=l.chainChoice[e.chainId]||{rank:0,workforceDelta:0},r=Math.min(5,Math.max(...e.perBurst.map(e=>e.ranked.length)));return l.chainChoice[e.chainId]={...t,rank:(t.rank+1)%Math.max(1,r)},l.useHints=!0,l}case 5:{let e=nf(n,[...i.runtime?.values()||[]].filter(e=>e.appointment&&e.appointment.holder));if(!e||o.length<2)return null;let t=o.filter(t=>t!==e.appointment.holder);return l.preferAssignments[e.appointment.uuid]=nf(n,t),l}case 6:{let e=d(nf(n,o));if(e.length<2)return null;let t=Math.floor(n()*(e.length-1)),r=e[t],i=e[t+1];if(r.taskId===i.taskId||c.get(r.taskId)?.has(i.taskId))return null;let s=(a[r.taskId]?.LS??0)+(l.priorityOffsets[r.taskId]||0),u=(a[i.taskId]?.LS??0)+(l.priorityOffsets[i.taskId]||0);return!Number.isFinite(s)||!Number.isFinite(u)?null:(l.priorityOffsets[i.taskId]=(l.priorityOffsets[i.taskId]||0)-Math.max(60,u-s+60),l)}case 7:{let e=nf(n,s||[]);if(!e)return null;let t=new Set(e.hints.chain.stages.flatMap(e=>e.instances)),r=i.items.some(e=>e.kind===`blocked`&&t.has(e.taskId)),a=l.chainChoice[e.chainId]||{rank:0,workforceDelta:0},o=r||n()<.5?-1:1,c=Math.max(1-e.k,Math.min(e.k-1,a.workforceDelta+o));return c===a.workforceDelta?null:(l.chainChoice[e.chainId]={...a,workforceDelta:c},l.useHints=!0,l)}default:return null}}function of(e,t,n,r,i,a={}){let o=a.budgetMs??i.searchBudgetMs??0,s=a.seed??i.seed??1,c=a.maxIterations??1/0,l=function(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}(s),u={dispatchOpts:r.dispatchOpts||{},balances:r.balances||[],participantIds:r.participantIds||[]},d=t.participants.filter(e=>e.role!==`spectator`).map(e=>e.id),f={previousPlan:a.previousPlan,now:a.now??u.dispatchOpts.now??0},p=r=>{let a=function(e,t,n){let r={...n.dispatchOpts||{}},i={...n.dispatchOpts?.preferAssignments||{}},a={};if(t.useHints&&n.balances&&n.balances.length){let r=gd(e,n.balances.map(e=>hd(e,t.chainChoice[e.chainId]||{})),n.participantIds);i={...i,...r.preferAssignments},a={...r.chunkPlan}}return r.preferAssignments={...i,...t.preferAssignments},r.chunkPlan={...a,...t.chunkPlan},r.priorityOffsets={...t.priorityOffsets},r}(e,r,u),o=du(e,t,n,a);return{state:r,opts:a,result:o,objective:td(o,e,t,i,f)}},m=performance.now(),h=p(r.state||rf(!1)),g=h,_=h,v=Math.max(1,.05*Math.abs(h.objective.total)),y=function(e){let t=new Map;for(let n of e.edges)t.has(n.from)||t.set(n.from,[]),t.get(n.from).push(n.to);let n=new Map,r=e=>{if(n.has(e))return n.get(e);let i=new Set;n.set(e,i);for(let n of t.get(e)||[]){i.add(n);for(let e of r(n))i.add(e)}return i};for(let t of e.order)r(t);return n}(e),b=0;for(;b<c;){let t=performance.now()-m;if(o<=0||t>=o)break;b++;let r=v*.01**Math.min(1,t/o),i=af(h.state,{r:l,graph:e,result:h.result,windows:n,cooks:d,balances:u.balances,descendants:y});if(!i)continue;let a=p(i),s=a.objective.total-h.objective.total;(s<=0||l()<Math.exp(-s/r))&&(h=a,a.objective.total<_.objective.total-1e-9&&(_=a))}return{opts:_.opts,state:_.state,result:_.result,objective:_.objective,iterations:b,improved:_.objective.total<g.objective.total-1e-9,ms:Math.round(performance.now()-m),initial:g}}var sf=1/0;function cf(e,t,n){return t.dishes.map(t=>{let r=(e.dishes||[]).find(e=>e.dishId===t.id),i=(t.serveTime+(t.lateTolerance||0)-n)/1e3;return!r||r.plannedServeRel===null||r.plannedServeRel===void 0?{dishId:t.id,late:3600,plannedServeRel:null,latestRel:i}:{dishId:t.id,late:Math.max(0,r.plannedServeRel-i),plannedServeRel:r.plannedServeRel,latestRel:i}})}function lf(e,t,n){return cf(e,t,n).reduce((e,t)=>e+t.late,0)}var uf=e=>Math.round(e/60);function df(e){let{graph:t,session:n,windows:r,dispatchOpts:i,policy:a}=e;if(a.miseEnPlace)return null;let o=null;for(let s of[3,1/0]){let c={...n,policy:{...a,floatWindowSeconds:s===1/0?1e9:(a.floatWindowSeconds??3600)*s}},l=du(t,c,r,i),u=lf(l,t,n.t0);if(u<(o?o.late:e.late)-1e-9&&(o={result:l,session:c,late:u,diagnostic:{code:`REPAIR_FLOAT`,message:`Floating preparation was allowed to start ${s===1/0?`any time`:`${s}× earlier`} to reduce lateness.`,delta:e.late-u}}),o&&o.late<=0)break}return o}function ff(e){let{graph:t,session:n,dispatchOpts:r,frozenWindows:i,windowOpts:a}=e,o=ml(t,n.t0,{slackBuffer:0,frozen:i,...a}),s=du(t,n,o.windows,r),c=lf(s,t,n.t0);return c>=e.late-1e-9?null:{result:s,windows:o.windows,late:c,diagnostic:{code:`REPAIR_SLACK`,message:`The ${uf(e.slack||0)} min safety slack before deadlines was dropped to reduce lateness.`,delta:e.late-c}}}function pf(e){let{graph:t,session:n,windows:r,dispatchOpts:i,policy:a,balances:o,participantIds:s}=e,c={...n,policy:{...a,minChunkSeconds:Math.min(60,a.minChunkSeconds||180)}},l={...i};if(o&&o.length){let e=gd(t,o.map(e=>hd(e,{workforceDelta:e.k})),s||[]);l.preferAssignments={...i.preferAssignments||{},...e.preferAssignments},l.chunkPlan={...e.chunkPlan,...i.chunkPlan||{}}}let u=du(t,c,r,l),d=lf(u,t,n.t0);return d>=e.late-1e-9?null:{result:u,session:c,dispatchOpts:l,late:d,diagnostic:{code:`REPAIR_CHUNK`,message:`Divisible work was chunked below the minimum run length and chains staffed fully, at the cost of more switches.`,delta:e.late-d}}}function mf(e){let{graph:t,session:n,dispatchOpts:r,frozenWindows:i,slack:a,windowOpts:o}=e,s=n.inventory?.holding||[],c=cf(e.result,t,n.t0).filter(e=>e.late>0),l=[];for(let e of c){let n=t.dishes.find(t=>t.id===e.dishId);if(!n||!Number.isFinite(n.hold))continue;let r=n.temperature===`hot`?`hot`:n.temperature===`cold`?`cold`:null,i=r?s.find(e=>e.keeps===r&&(e.slots||0)>0):null;i&&l.push({dish:n,holding:i})}if(!l.length)return null;let u={...t.tasks},d=t.edges.map(e=>({...e}));for(let{dish:e,holding:t}of l){let n=t.maxHold||sf;for(let t of d)t.kind===`maxlag`&&t.to===e.sinkId&&(t.hold=Math.max(t.hold||0,n),u[t.from]&&(u[t.from]={...u[t.from],hold:Math.max(u[t.from].hold||0,n)}))}let f={...t,tasks:u,edges:d},p=ml(f,n.t0,{slackBuffer:a||0,frozen:i,...o}),m=du(f,n,p.windows,r),h=lf(m,f,n.t0);if(h>=e.late-1e-9)return null;let g=l.map(({dish:e,holding:t})=>`${e.title}: transfer the finished portions to the ${t.type}`).join(`; `);return{result:m,graph:f,windows:p.windows,late:h,diagnostic:{code:`REPAIR_HOLDING`,message:`A holding resource decouples portions from the serve time. ${g}.`,delta:e.late-h,holding:l.map(e=>({dish:e.dish.id,type:e.holding.type}))}}}var hf=e=>Math.ceil(e/60),gf=1/0;function _f(e,t,n={}){let r=n.freshChoice&&Object.keys(n.freshChoice).length?[n.freshChoice]:null,i=r?r.filter(()=>e.dishes.some(e=>e.fresh&&!e.fresh.fixed)):function(e){let t=e.dishes.filter(e=>e.fresh&&e.fresh.afterServing&&!e.fresh.fixed);if(!t.length)return[];let n=[{}];for(let e of t)n=n.flatMap(t=>uo.map(n=>({...t,[e.id]:n})));return n.slice(0,8)}(e);if(!i.length)return ep(e,t,n);let a=null;for(let r of i){let i=ep(mo(po(e,r)),t,n);i.report.freshChoice={...r},(!a||i.report.objective.total<a.report.objective.total-1e-9)&&(a=i)}return a}function ep(e,t,n={}){let r=Date.now(),i=function(e){let t=ll(e.policy),n=(e.participants||[]).map(dl),r=e.inventory||{tools:[],appliances:[],stations:[],holding:[],cleaning:{}};return{...e,policy:t,participants:n,inventory:r}}(t),a=i.policy,o=n.mode||(i.startTime&&n.frozen?`online`:`offline`),s=n.now??i.now??i.startTime??null,c=s===null,l=function(e,t){let n=Object.values(e.tasks).reduce((e,t)=>e+(t.active||0),0);return Math.max(t.slackBufferMinSeconds,t.slackBufferFraction*n/Math.max(1,Object.keys(e.tasks).length))}(e,a),u,d={targetLead:n._targetLead,notBefore:n._notBefore};if(s===null){let t=Math.min(...e.dishes.map(e=>e.serveTime))-216e5;u=ml(e,t,{slackBuffer:l,...d});let n=t+(u.suggestedStart-l)*1e3;s=Math.floor(n/1e3)*1e3}let f=n.frozen?function(e,t){let n=e=>(e-t)/1e3;return{done:(e.done||[]).map(e=>({...e,start:n(e.start),end:n(e.end)})),running:(e.running||[]).map(e=>({...e,start:n(e.start),remainingActive:e.remainingActive,...e.chunks?{chunks:e.chunks.map(e=>({...e,start:n(e.start),activeEnd:n(e.activeEnd)}))}:{}})),appointments:(e.appointments||[]).map(e=>({...e,start:n(e.start),end:n(e.end)}))}}(n.frozen,s):void 0;u=ml(e,s,{slackBuffer:l,frozen:f?ap(f,e):void 0,...d}),i.t0=s;for(let e of i.participants)e.availabilityRel=e.availability?e.availability.map(([e,t])=>[e===null?-gf:(e-s)/1e3,t===null?gf:(t-s)/1e3]):null;let p={frozen:f,now:0,preferAssignments:n.preferAssignments},m=(t,r=e,o={})=>td(t,r,i,a,{previousPlan:n.previousPlan,now:0,...o}),h=du(e,i,u.windows,p),g=m(h),_=p,v=e,y=i.participants.filter(e=>e.role!==`spectator`),b=y.map(e=>e.id).sort((e,t)=>(h.loads[e]||0)-(h.loads[t]||0)||(e<t?-1:+(e>t))),x=[],S=!1;if(y.length){for(let t of sd(e)){let n=t.firstIds.map(e=>h.runtime.get(e)).filter(e=>e&&e.start!==null&&e.start!==void 0),r=n.length?Math.min(...n.map(e=>e.start)):void 0;x.push(md(t,y.length,e,i,a,{windows:u.windows,start:r}))}if(x.length){let t=gd(e,x,b),r={...p,preferAssignments:{...n.preferAssignments||{},...t.preferAssignments},chunkPlan:t.chunkPlan},a=du(e,i,u.windows,r),o=m(a);o.total<g.total-1e-9&&(h=a,g=o,_=r,S=!0)}}let C=n.budgetMs??(o===`online`?a.replanBudgetMs:a.searchBudgetMs)??0,w=n.maxIterations??(o===`online`?a.replanIterations:a.searchIterations)??1/0,T={iterations:0,improved:!1,budgetMs:C,ms:0};if(C>0&&w>0&&y.length){let t=of(e,i,u.windows,{dispatchOpts:p,balances:x,participantIds:b,state:rf(S)},a,{budgetMs:C,maxIterations:w,seed:a.seed,previousPlan:n.previousPlan,now:0});(T={iterations:t.iterations,improved:t.objective.total<g.total-1e-9,budgetMs:C}).improved&&(h=t.result,g=t.objective,_=t.opts)}let E=[];if(y.length&&(lf(h,e,s)>0||u.criticalPathInfeasible)){let t=function(e){let t={...e};t.late=lf(t.result,t.graph,t.session.t0);let n=[],r=[];for(let e of[df,ff,pf,mf]){if(t.late<=0)break;let i=null;try{i=e(t)}catch(t){n.push({code:`REPAIR_ERROR`,message:`${e.name} failed: ${t.message}`});continue}i&&(t.result=i.result,i.session&&(t.session=i.session),i.windows&&(t.windows=i.windows),i.graph&&(t.graph=i.graph),i.dispatchOpts&&(t.dispatchOpts=i.dispatchOpts),t.late=i.late,n.push(i.diagnostic),r.push(i.diagnostic.code))}return n.push(...function(e){let{graph:t,result:n}=e,r=[];for(let e of t.dishes){let t=(n.dishes||[]).find(t=>t.dishId===e.id);t&&Number.isFinite(e.hold)&&t.spread-e.hold>=30&&r.push({code:`REPAIR_SPREAD`,message:`${e.title}: the batches finish ${uf(t.spread)} min apart, ${uf(t.spread-e.hold)} min more than the ${uf(e.hold)} min hold; they are scheduled back-to-back so the spread is minimal.`,dish:e.id,delta:t.spread-e.hold})}return r}(t)),(t.late>0||t.criticalPathInfeasible)&&(n.push(...function(e){let{graph:t,result:n,session:r}=e,i=cf(n,t,r.t0).filter(e=>e.late>0);if(!i.length)return[];let a=i.reduce((e,t)=>t.late>e.late?t:e,i[0]),o=t.dishes.find(e=>e.id===a.dishId),s=[];for(let e of i){let n=t.dishes.find(t=>t.id===e.dishId),r=n.serveTime===o.serveTime,c=r?a.late:e.late;s.push({code:`REPAIR_DELAY`,message:`${n.title}: serve ${hf(c)} min later (${new Date(n.serveTime+c*1e3).toISOString().slice(11,16)} UTC)${r&&i.length>1?`, together with the dishes sharing its serve time`:``}. Proposal, not applied.`,dish:n.id,delta:c,proposedServeTime:n.serveTime+Math.ceil(c)*1e3})}return s}(t)),n.push(...function(e){let{graph:t,result:n,session:r}=e,i=lf(n,t,r.t0),a=!!e.criticalPathInfeasible;if(i<=0&&!a)return[];let o=Math.max(i,a&&e.criticalShortfall||0),s=r.participants.filter(e=>e.role!==`spectator`).length;return[{code:`REPAIR_START`,message:`${r.startTime!==null&&r.startTime!==void 0?`Start ${hf(o)} min earlier${a?` (the critical path does not fit from this start)`:``}, or add a participant (${s} now).`:`Add a participant (${s} now) or start ${hf(o)} min earlier; ${a?`the critical path does not fit`:`the people are the bottleneck`}.`} Proposal, not applied.`,delta:o,participants:s}]}(t))),{result:t.result,graph:t.graph,session:t.session,windows:t.windows,dispatchOpts:t.dispatchOpts,diagnostics:n,applied:r,late:t.late}}({graph:e,session:i,windows:u.windows,dispatchOpts:_,result:h,policy:a,slack:l,frozenWindows:f?ap(f,e):void 0,balances:x,participantIds:b,windowOpts:d,criticalPathInfeasible:u.criticalPathInfeasible,criticalShortfall:u.criticalShortfall});h=t.result,v=t.graph||e,E.push(...t.diagnostics),g=m(h,v)}let D=[...e.diagnostics||[],...h.diagnostics,...E];u.criticalPathInfeasible&&D.push({code:`CRITICAL_PATH`,message:`Even with unlimited people the dishes cannot all finish on time from this start. Start earlier or move a serve time.`});let O=e=>s+Math.round(e*1e3),k=i.participants.filter(e=>e.role!==`spectator`).map(e=>({participantId:e.id,items:[],report:null})),A=new Map(k.map(e=>[e.participantId,e])),j=h.items.map(e=>({...e,start:O(e.start),end:O(e.end),passiveUntil:e.passiveUntil!==null&&e.passiveUntil!==void 0?O(e.passiveUntil):null,window:e.window?{earliest:O(e.window.earliest),latest:O(e.window.latest)}:null,timer:e.timer?{...e.timer,firesAt:O(e.timer.firesAt)}:null,...e.after?{after:{...e.after,until:O(e.after.until)}}:{},inputsFrom:e.inputsFrom.map(e=>({...e,byTime:O(e.byTime)})),outputsTo:e.outputsTo.map(e=>({...e,byTime:O(e.byTime)}))}));for(let e of j)if(e.kind===`work`&&e.passiveUntil){let t=h.runtime.get(e.taskId);t&&t.appointment&&(e.timer={title:e.title,durationSeconds:t.task.passive,firesAt:O(t.end),holder:t.appointment.holder,appointmentUuid:t.appointment.uuid})}for(let e of j){let t=A.get(e.participantId);t&&t.items.push(e)}for(let e of k)e.items.sort((e,t)=>e.start-t.start||(e.kind===`blocked`?-1:1));let M=function(e,t,n,r,i){let a=new Map(t.map(e=>[e.id,[]]));for(let t of e)a.has(t.participantId)&&t.kind!==`blocked`&&a.get(t.participantId).push(t);let o=(e,t,n)=>(a.get(e)||[]).some(e=>e.start<n&&t<e.end),s={};for(let e of t){let i=(a.get(e.id)||[]).slice().sort((e,t)=>e.start-t.start),c=0;for(let e=1;e<i.length;e++)iu(i[e-1].context,i[e].context)||c++;let l=0;for(let n=1;n<i.length;n++){let r=i[n-1].end,a=i[n].start;a-r<=0||t.some(t=>t.id!==e.id&&o(t.id,r,a))&&(l=Math.max(l,a-r))}s[e.id]={load:Math.round(n[e.id]||0),expectedLoad:Math.round(r[e.id]||0),switches:c,longestLopsidedIdle:Math.round(l),timersHeld:e.timers?e.timers.length:0}}return s}(h.items,h.participants,h.loads,h.expected,a);for(let e of k)e.report=M[e.participantId]||{load:0,expectedLoad:0,switches:0,longestLopsidedIdle:0,timersHeld:0};let ee=e.dishes.map(t=>{let n=h.dishes.find(e=>e.dishId===t.id)||{},r=n.plannedServeRel!==null&&n.plannedServeRel!==void 0?O(n.plannedServeRel):null,i=r===null?null:Math.max(0,(r-(t.serveTime+(t.lateTolerance||0)))/1e3),a=Number.isFinite(t.hold)?t.hold:null;r!==null&&i>0&&D.push({code:`LATE`,message:`${t.title} is planned ${hf(i)} min after its serve window.`,dish:t.id,delta:i}),a!==null&&n.spread-a>=30&&D.push({code:`SPREAD`,message:`${t.title}: portions finish ${Math.round(n.spread/60)} min apart, more than the ${Math.round(a/60)} min hold.`,dish:t.id,delta:n.spread-a});let o=r===null?null:Math.max(0,Math.round((r-t.serveTime)/1e3)),s={dishId:t.id,title:t.title,serveTarget:t.serveTime,plannedServe:r,spread:Math.round(n.spread||0),holdUsed:a,late:i===null?null:Math.round(i),behind:o};return t.fresh&&(s.fresh={servings:t.fresh.servings,choice:t.fresh.choice,tasks:t.fresh.freshTasks||[],afterServing:t.fresh.afterServing},s.readyBy=[...new Set(e.edges.filter(e=>e.to===t.sinkId&&e.kind===`fs`).map(e=>e.from))]),s});!h.done&&!D.some(e=>e.code===`NO_PARTICIPANTS`)&&D.push({code:`INCOMPLETE`,message:`Some tasks could not be scheduled.`});let N=j.map(e=>e.passiveUntil||e.end),te=N.length?Math.max(...N):s,P={mode:o,status:n.status||(o===`online`?`running`:`draft`),seed:a.seed,computedAt:Date.now(),now:n.now??i.now??s,startTime:s,endTime:te,diagnostics:D,diff:null,lanes:k,dishes:ee,report:{toolShortages:function(e,t){let n=new Map;for(let t of e)for(let e of t.items){if(e.kind!==`blocked`||e.waitedFor?.resource!==`tool`)continue;let t=n.get(e.waitedFor.type)??{type:e.waitedFor.type,waits:0,seconds:0,items:[]};t.waits+=1,t.seconds+=(e.end-e.start)/1e3,t.items.push(e.uuid),n.set(e.waitedFor.type,t)}return[...n.values()].sort((e,t)=>t.seconds-e.seconds||e.type.localeCompare(t.type)).map(e=>({type:e.type,waits:e.waits,minutes:Math.round(e.seconds/6)/10,count:(e=>t?.tools?.find(t=>t.type===e)?.count??null)(e.type),items:e.items}))}(k,i.inventory),targets:{lead:{...n._targetLead||{}},notBefore:{...n._notBefore||{}}},fairness:function(e,t){let n=0;for(let r of Object.keys(t)){let i=Math.max(1,t[r]),a=(e[r]||0)/i-1;n+=a*a}return Math.round(n*1e3)/1e3}(h.loads,h.expected),loads:Object.fromEntries(Object.keys(h.expected).map(e=>[e,{load:Math.round(h.loads[e]||0),expected:Math.round(h.expected[e]||0)}])),switches:Object.values(M).reduce((e,t)=>e+t.switches,0),interruptsRisk:D.filter(e=>e.code===`NO_APPOINTMENT_HOLDER`).length,makespan:Math.round((te-s)/1e3),planningMs:Date.now()-r,objective:{total:g.total,terms:g.terms,weighted:g.weighted},search:{...T,hintsApplied:S},chains:x.map(e=>({chainId:e.chainId,dishId:e.dishId,stream:e.stream,units:e.units,organisation:e.organisation,groups:e.groups,replicas:e.replicas,workforce:e.workforce,cycle:e.cycle,sink:{binding:e.sink.binding,rate:Number.isFinite(e.sink.rate)?e.sink.rate:null,bufferUnits:Number.isFinite(e.sink.bufferUnits)?e.sink.bufferUnits:null,bindsChain:e.sink.bindsChain},perBurst:e.perBurst.map(e=>({units:e.units,workforce:e.workforce,organisation:e.organisation,slack:Math.round(e.slack)}))}))},shoppingList:function(e){let t={};for(let n of e.dishes||[]){let e=n.recipe;if(!e)continue;let r=new Map((e.ingredients||[]).map(e=>[e.id,e]));for(let i of e.tasks||[]){let e=i.operation===`join`?i.steps||[]:[i];for(let i of e){if(i.operation!==`measure`||!i.options||!i.options.amount)continue;let e=i.options.amount;for(let a of i.inputs||[]){let i=r.get(a.ref);if(!i)continue;let o=fn({number:(e.number||0)*(n.scale||1),unit:e.unit||``}),s=`${i.name}|${o.unit}`;t[s]||(t[s]={name:i.name,amount:0,unit:o.unit}),t[s].amount+=o.number}}}}return Object.values(t).map(e=>({...e,amount:Math.round(e.amount*100)/100})).sort((e,t)=>e.name.localeCompare(t.name))}(i)},ne=D.some(e=>e.code===`NO_PARTICIPANTS`)?[]:pu(P,v,{minPassive:a.minAppointmentPassiveSeconds});if(ne.length){P.diagnostics.push({code:`INVARIANT`,message:ne.slice(0,5).join(`; `),count:ne.length});let e=m(h,v,{extraViolations:ne.length});P.report.objective={total:e.total,terms:e.terms,weighted:e.weighted}}if(P.report.planningMs=Date.now()-r,!n._startRetry){let r=e=>Math.max(e.late||0,(e.behind??0)>60?e.behind:0),a=e=>Math.max(0,...e.dishes.map(r)),o=a(P)>0,l=!!n.frozen;if(o||!l&&np(P,e)>0){let u=e=>Math.max(0,...e.dishes.map(e=>e.late||0)),d=t=>[u(t),a(t),t.dishes.reduce((e,t)=>e+r(t),0),np(t,e),-t.startTime],f=(e,t)=>{let n=d(e),r=d(t);for(let e=0;e<n.length;e++)if(n[e]!==r[e])return n[e]<r[e];return!1},p=P,m={sess:t,lead:{...n._targetLead||{}},notBefore:n._notBefore},h=P,g={...n._targetLead||{}},_=0;for(let i=0;i<(l?3:6)&&o&&a(p)>0;i++){for(let e of h.dishes)r(e)>0&&(g[e.dishId]=(g[e.dishId]||0)+Math.ceil(r(e)/60)*60+60);if(!Object.keys(g).length)break;_=Math.max(_+(a(h)>0?0:300),...Object.values(g));let i=c?{...t,startTime:s-_*1e3}:t;if(h=_f(e,i,{...n,...l?{budgetMs:0,maxIterations:0}:{},_startRetry:!0,_targetLead:{...g}}),a(h)===0&&np(h,e)>np(p,e)+60)for(let e of h.dishes)g[e.dishId]&&(g[e.dishId]=Math.max(0,g[e.dishId]-120));f(h,p)&&(p=h,m={sess:i,lead:{...g}})}for(let t=0;t<(l?0:3);t++){let t=ip(p,e,m.notBefore,1);if(!t)break;let r=ip(p,e,m.notBefore,.5)||{},i=Object.keys(t).filter(e=>t[e]!==m.notBefore?.[e]).sort().slice(0,3),a=(e,t)=>e[t]===void 0?[]:[{...m.notBefore,[t]:e[t]}],o=[t,...i.length>1?i.flatMap(e=>a(t,e)):[],...i.flatMap(e=>a(r,e))],s=null;for(let t of o){let r=_f(e,m.sess,{...n,_startRetry:!0,_targetLead:m.lead,_notBefore:t});if(f(r,p)){s={tight:r,notBefore:t};break}}if(!s)break;p=s.tight,m={...m,notBefore:s.notBefore}}if(l&&p!==P){let t=_f(e,m.sess,{...n,_startRetry:!0,_targetLead:m.lead,_notBefore:m.notBefore});f(p,t)||(p=t)}if(p!==P&&(o&&c&&(p.diagnostics=p.diagnostics.filter(e=>e.code!==`REPAIR_START`)),p.status=P.status),!o)return F(p,m);let v=u(p),y=i.participants.filter(e=>e.role!==`spectator`).length;return c&&p.startTime<s&&v>0&&p.diagnostics.push({code:`START_EARLIER`,message:`Start at ${(e=>new Date(e).toISOString().slice(11,16))(p.startTime)} UTC, ${Math.round((s-p.startTime)/6e4)} min earlier than the minimum, so lateness is reduced.`,delta:Math.round((s-p.startTime)/1e3)}),v>0&&c&&p.diagnostics.push({code:`NEEDS_HELPER`,message:`${y===1?`One cook cannot`:`${y} cooks cannot`} get every dish ready on time, however early they start: the steps that must follow each other closely do not fit. Add a helper, or serve ${Math.ceil(v/60)} min later.`,delta:v,participants:y}),F(p,m)}return F(P,{sess:t,lead:n._targetLead,notBefore:n._notBefore})}return P;function F(t,r){let i=a.preheatMarginSeconds??120,o=!!n.frozen,s=t=>[(e=>Math.max(0,...e.dishes.map(e=>e.late||0)))(t),t.dishes.reduce((e,t)=>e+(t.behind||0),0),np(t,e)+tp(t,e,i).over],c=(e,t)=>{let n=s(e),r=s(t);for(let e=0;e<n.length;e++)if(Math.abs(n[e]-r[e])>1e-6)return n[e]<r[e];return!1},l=t,u={...r.notBefore||{}};for(let t=0;t<(o?1:2);t++){let t=tp(l,e,i).list.filter(e=>e.over>30&&!e.frozen);if(!t.length)break;let a=!1;for(let i of t){let t=i.start+i.over*1e3,s=l.lanes.flatMap(e=>e.items).filter(e=>(e.kind===`work`||e.kind===`resume`)&&e.taskId!==i.taskId&&e.start<t&&e.end>t&&e.start>i.start).map(e=>e.start-1e3),d=[...new Set([t,...s.sort((e,t)=>t-e).slice(0,o?1:3)])].filter(e=>e>i.start);for(let t of d){let s={...u,[i.taskId]:Math.floor(t/1e3)*1e3},d=_f(e,r.sess,{...n,...o?{budgetMs:0,maxIterations:0}:{},_startRetry:!0,_targetLead:r.lead,_notBefore:s});if(c(d,l)){l=d,u=s,a=!0;break}}}if(!a)break}return l!==t&&(l.status=t.status,l.diagnostics=[...l.diagnostics.filter(e=>e.code!==`START_EARLIER`&&e.code!==`NEEDS_HELPER`),...t.diagnostics.filter(e=>e.code===`START_EARLIER`||e.code===`NEEDS_HELPER`)]),l}}function tp(e,t,n=0){let r=e.lanes.flatMap(e=>e.items),i=[];for(let e of Object.values(t.tasks)){if(e.operation!==`preheat-oven`)continue;let a=r.find(t=>t.taskId===e.id&&t.kind===`work`);if(!a||!a.passiveUntil)continue;let o=new Set(t.edges.filter(t=>t.from===e.id&&t.kind===`fs`).map(e=>e.to)),s=r.filter(e=>o.has(e.taskId)&&(e.kind===`work`||e.kind===`appointment`)).map(e=>e.actualStart||e.start);if(!s.length)continue;let c=Math.min(...s),l=(c-a.passiveUntil)/1e3;i.push({taskId:e.id,start:a.start,hotAt:a.passiveUntil,firstUse:c,wait:l,over:Math.max(0,l-n),frozen:a.status===`started`||a.status===`done`})}return{list:i,over:i.reduce((e,t)=>e+t.over,0)}}function np(e,t){return Math.round(rp(e,t).reduce((e,t)=>e+Math.max(0,t.gap-t.hold),0))}function rp(e,t){let n=new Map;for(let t of e.lanes)for(let e of t.items){if(!(e.kind===`work`||e.kind===`resume`||e.kind===`appointment`&&!String(e.uuid).endsWith(`@done`)))continue;let t=e.passiveUntil||e.end,r=n.get(e.taskId);r?(r.start=Math.min(r.start,e.start),r.end=Math.max(r.end,t)):n.set(e.taskId,{start:e.start,end:t})}for(let r of e.dishes){let e=t.dishes.find(e=>e.id===r.dishId);e&&r.plannedServe!==null&&n.set(e.sinkId,{start:r.plannedServe,end:r.plannedServe})}let r=[];for(let e of t.edges){if(e.kind!==`maxlag`||!Number.isFinite(e.hold))continue;let t=n.get(e.from),i=n.get(e.to);t&&i&&r.push({from:e.from,to:e.to,hold:e.hold,start:t.start,gap:(i.start-t.end)/1e3})}return r}function ip(e,t,n={},r=1){let i=new Map;for(let n of rp(e,t)){let e=i.get(n.from)??{start:n.start,over:0,minGap:1/0};e.over=Math.max(e.over,n.gap-n.hold),e.minGap=Math.min(e.minGap,n.gap),i.set(n.from,e)}let a={...n},o=!1;for(let[e,{start:n,over:s,minGap:c}]of i){let i=Math.floor(Math.min(s*r,c-60)/60)*60;i>=60&&t.tasks[e]?.kind!==`sink`&&(a[e]=n+i*1e3,o=!0)}return o?a:null}function ap(e,t){let n={};for(let r of e.done)t.tasks[r.taskId]&&(n[r.taskId]={start:r.start,end:r.end});for(let r of e.running){let e=t.tasks[r.taskId];e&&(n[r.taskId]={start:r.start,end:Math.max(0,r.remainingActive||0)+(e.passive||0)})}return n}function op(e,t,n={}){let r=n.graph||null;if(!r){if(typeof sl!=`function`)throw Error(`createState: no graph given and buildGraph is not available in src/graph`);if(!t)throw Error(`createState: a catalogue is required to build the graph`);r=sl(e,t)}let i=n.draft||_f(r,e,{mode:`offline`,status:`draft`});return{session:e,graph:r,catalogue:t||null,plan:i,events:[],frozen:{},lastReason:null}}var sp=new Set([`work`,`resume`,`appointment`,`cleaning`,`check`,`setup`]);function cp(e){return ll(e.policy)}function lp(e,t){let n=(e.participants||[]).find(e=>e.id===t);return n?dl(n):null}function Q(e){return e.lanes.flatMap(e=>e.items)}function up(e,t){if(!t)return null;for(let n of e.lanes)for(let e of n.items)if(e.uuid===t)return{item:e,lane:n};let n=null;for(let r of e.lanes)for(let e of r.items)if(e.taskId===t&&sp.has(e.kind)){if(e.status!==`done`)return{item:e,lane:r};n||={item:e,lane:r}}return n}function dp(e){return e.slice().sort((e,t)=>e.start-t.start||(e.kind===`blocked`?-1:1))}function fp(e){return{participantId:e,items:[],report:{load:0,expectedLoad:0,switches:0,longestLopsidedIdle:0,timersHeld:0}}}function pp(e,t,n){let r=e.lanes.map(e=>e.items.some(e=>e.uuid===t)?{...e,items:dp(e.items.map(e=>e.uuid===t?typeof n==`function`?n(e):{...e,...n}:e))}:e);return{...e,lanes:r}}function mp(e,t,n){let r=up(e,t);if(!r||r.lane.participantId===n)return e;let i={...r.item,participantId:n},a=!1,o=e.lanes.map(e=>e.participantId===r.lane.participantId?{...e,items:e.items.filter(e=>e.uuid!==t)}:e.participantId===n?(a=!0,{...e,items:dp([...e.items,i])}):e);return a||o.push({...fp(n),items:[i]}),{...e,lanes:o}}function hp(e,t){return e.lanes.some(e=>e.participantId===t)?e:{...e,lanes:[...e.lanes,fp(t)]}}function gp(e,t){if(!e)return null;let n=e.items.filter(e=>e.status===`started`&&sp.has(e.kind)&&(e.actualStart??e.start)<=t);return n.length===0?null:n.sort((e,t)=>(t.actualStart??t.start)-(e.actualStart??e.start))[0]}function _p(e){return Math.max(0,(e.end-e.start)/1e3)}function em(e,t,n){let r=e.graph.tasks[t.taskId],i=lp(e.session,t.participantId),a=i&&i.speed>0?i.speed:1,o=t.progress;if(o&&o.done!==null&&o.done!==void 0&&o.of>0&&r&&r.perUnit>0)return Math.max(0,(o.of-o.done)*r.perUnit/a);let s=t.resumedAt??t.actualStart??t.start,c=Math.max(0,(n-s)/1e3);return Math.max(0,_p(t)-c)}function tm(e,t,n){return t.status===`started`?n+em(e,t,n)*1e3:t.end}function nm(e){return e.window&&e.window.earliest!==void 0&&e.window.earliest!==null?e.window.earliest:e.timer&&e.timer.firesAt?e.timer.firesAt:e.start}function rm(e,t){if(t.units)return t.units.to-t.units.from+1;let n=e.graph.tasks[t.taskId];return n&&n.units||1}function im(e,t){return t?{...e,start:e.start+t,end:e.end+t,passiveUntil:e.passiveUntil!==null&&e.passiveUntil!==void 0?e.passiveUntil+t:e.passiveUntil,window:e.window?{earliest:e.window.earliest+t,latest:e.window.latest+t}:e.window,timer:e.timer?{...e.timer,firesAt:e.timer.firesAt+t}:e.timer}:e}var am=e=>Math.round(e/1e3),om=e=>e>=0?`${am(e)} s late`:`${am(-e)} s early`;function sm(e,t){if(!t.uuid)throw Error(`applyEvent(${t.type}): uuid required`);return up(e.plan,t.uuid)}function cm(e,t){return{state:e,replanNeeded:!1,reason:`${t.type} ignored: unknown item '${t.uuid}' (stale after a re-plan?)`,ignored:!0}}function lm(e,t,n){if(!n||!t.timer||!t.timer.appointmentUuid)return e;let r=up(e,t.timer.appointmentUuid);return!r||r.item.status!==`planned`?e:pp(e,r.item.uuid,e=>im(e,n))}function um(e,t,n,r,i){if(!(r>0)||!n.timer||!n.timer.appointmentUuid||!i)return!1;let a=up(e,n.timer.appointmentUuid),o=up(t,n.timer.appointmentUuid);if(!a||!o||o.item.status!==`planned`)return!1;let s=o.item,c=(i.tasks[s.taskId]?.appliance??i.tasks[n.taskId]?.appliance)?.type??null;return c?Q(t).some(e=>e.uuid===s.uuid||e.uuid===n.uuid||e.status!==`planned`||!sp.has(e.kind)||e.start<a.item.start||e.start>=s.end?!1:e.taskId!==n.taskId&&i.tasks[e.taskId]?.appliance?.type===c):!1}function $(e,t,n,r,i,a,o){if(!a&&n!==e.plan){let e=function(e,t){let n=new Set((t?.edges||[]).filter(e=>e.kind===`stream`).map(e=>`${e.from}>${e.to}`)),r=e=>sp.has(e.kind)&&e.kind!==`check`,i=e=>r(e)&&!/@done$/.test(e.uuid),a=new Map,o=e=>a.get(e.uuid)||e;for(let t=0;t<200;t++){let t=!1,s=new Map,c=new Map;for(let t of e.lanes)for(let e of t.items){let t=o(e);if(i(t)&&s.set(t.taskId,Math.max(s.get(t.taskId)??-1/0,t.passiveUntil??t.end)),r(t))for(let e of t.tools||[])c.has(e.instanceId)||c.set(e.instanceId,[]),c.get(e.instanceId).push(t)}for(let i of e.lanes){let e=-1/0;for(let l of i.items.filter(r).map(o).sort((e,t)=>e.start-t.start)){if(l.status===`planned`){let r=l.start;for(let e of l.dependencies||[])e!==l.taskId&&!n.has(`${e}>${l.taskId}`)&&s.has(e)&&(r=Math.max(r,s.get(e)));for(let e of l.tools||[])for(let t of c.get(e.instanceId))t.participantId!==l.participantId&&(t.start<l.start||t.start===l.start&&t.uuid<l.uuid)&&!fu(t,l,n)&&(r=Math.max(r,t.end));let i=r>l.start;if(i||(r=Math.max(r,e)),r>l.start){let e=r-l.start;a.set(l.uuid,{...l,plannedStart:l.plannedStart??l.start,plannedEnd:l.plannedEnd??l.end,start:r,end:l.end+e,passiveUntil:l.passiveUntil?l.passiveUntil+e:l.passiveUntil,timer:l.timer&&l.kind!==`appointment`?{...l.timer,firesAt:l.timer.firesAt+e}:l.timer}),t=!0}if(i)continue}e=Math.max(e,o(l).end)}}if(!t)break}if(!a.size)return{plan:e,lateAppointments:[]};let s=e.lanes.map(e=>e.items.some(e=>a.has(e.uuid))?{...e,items:dp(e.items.map(o))}:e),c=[...a.values()].filter(e=>e.kind===`appointment`&&e.start>(e.window?e.window.latest:e.plannedStart));return{plan:{...e,lanes:s},lateAppointments:c}}(n,i);n=e.plan,e.lateAppointments.length&&(a=!0,o=`${o}; '${e.lateAppointments[0].title}' can no longer be handled in time`)}let s={...e,plan:n,session:r,graph:i,events:[...e.events,t]};return a&&(s.lastReason=o),{state:s,replanNeeded:a,reason:o}}function dm(e,t,n){let r=sm(e,t);if(!r)return cm(e,t);let{item:i}=r;if(i.status===`done`)return $(e,t,e.plan,e.session,e.graph,!1,`'${i.title}' is already done`);let a=e.plan,o=t.participantId||i.participantId,s=o!==i.participantId;s&&(a=mp(a,i.uuid,o));let c=t.at-i.start,l=t.at-(i.plannedStart??i.start);a=pp(a,i.uuid,e=>{let n={...im(e,c),status:`started`,participantId:o,actualStart:e.status===`paused`?e.actualStart??t.at:t.at,plannedStart:e.plannedStart??e.start,plannedEnd:e.plannedEnd??e.end};return e.status===`paused`&&(n.resumedAt=t.at),n});let u=a;return a=lm(a,i,c),s?$(e,t,a,e.session,e.graph,!0,`'${i.title}' started by ${o} instead of ${i.participantId}`):Math.abs(l)>n?$(e,t,a,e.session,e.graph,!0,`'${i.title}' started ${om(l)}`):um(u,a,i,c,e.graph)?$(e,t,a,e.session,e.graph,!0,`'${i.title}' started ${om(c)}; its take-out now comes after a step that waits for it`):$(e,t,a,e.session,e.graph,!1,`'${i.title}' started on time`)}function fm(e,t,n){let r=sm(e,t);if(!r)return cm(e,t);let{item:i}=r,a=e.plan,o=t.participantId||i.participantId,s=o!==i.participantId;s&&(a=mp(a,i.uuid,o));let c=i.status!==`started`&&i.status!==`paused`,l=_p(i)*1e3,u=t.at-i.end,d=i.passiveUntil!==null&&i.passiveUntil!==void 0?Math.max(0,i.passiveUntil-i.end):0;a=pp(a,i.uuid,e=>({...e,status:`done`,participantId:o,actualEnd:t.at,end:t.at,actualStart:c?t.at-l:e.actualStart??e.start,start:c?t.at-l:e.start,plannedStart:e.plannedStart??e.start,plannedEnd:e.plannedEnd??e.end,passiveUntil:d>0||e.passiveUntil?t.at+d:e.passiveUntil,timer:e.timer?{...e.timer,firesAt:e.timer.firesAt+u}:e.timer,progress:e.progress?{...e.progress,done:e.progress.of}:e.progress}));let f=a;return a=lm(a,i,u),s?$(e,t,a,e.session,e.graph,!0,`'${i.title}' done by ${o} instead of ${i.participantId}`):Math.abs(u)>n?$(e,t,a,e.session,e.graph,!0,`'${i.title}' done ${om(u)}`):um(f,a,i,u,e.graph)?$(e,t,a,e.session,e.graph,!0,`'${i.title}' done ${om(u)}; its take-out now comes after a step that waits for it`):$(e,t,a,e.session,e.graph,!1,`'${i.title}' done on time`)}function pm(e,t){let n=sm(e,t);if(!n)return cm(e,t);let{item:r}=n,i=e.graph.tasks[r.taskId],a=lp(e.session,r.participantId),o=a&&a.speed>0?a.speed:1,s=t.units??(t.payload&&t.payload.units)??null,c=rm(e,r),l=s==null?null:Math.max(0,c-s),u=r.resumedAt??r.actualStart??r.start,d=Math.max(0,(t.at-u)/1e3),f=l!==null&&i&&i.perUnit>0?l*i.perUnit/o:Math.max(0,_p(r)-d),p=i&&i.resumeCost!==void 0&&i.resumeCost!==null?i.resumeCost:20,m=t.at+p*1e3,h=m+Math.round(f*1e3),g=r.passiveUntil!==null&&r.passiveUntil!==void 0?Math.max(0,r.passiveUntil-r.end):0;return $(e,t,pp(e.plan,r.uuid,e=>({...e,status:`paused`,kind:`resume`,pausedAt:t.at,actualStart:e.actualStart??u,plannedStart:e.plannedStart??e.start,plannedEnd:e.plannedEnd??e.end,progress:{done:s??null,of:c,remainingActive:f},units:e.units&&l!==null?{from:e.units.from+(s||0),to:e.units.to,of:e.units.of}:e.units,start:m,end:h,passiveUntil:g>0?h+g:e.passiveUntil,timer:e.timer?{...e.timer,firesAt:h+g}:e.timer,instructions:l===null?`Resume: ${e.instructions||e.title}`:`Resume: ${l} of ${c} left. ${e.instructions||``}`.trim()})),e.session,e.graph,!0,`'${r.title}' paused${l===null?``:` with ${l} unit(s) left`}`)}function mm(e,t,n){let r=sm(e,t);if(!r)return cm(e,t);let{item:i}=r,a=e.graph.tasks[i.taskId],o=lp(e.session,i.participantId),s=o&&o.speed>0?o.speed:1,c=t.units??(t.payload&&t.payload.units)??null,l=rm(e,i);if(c==null)return $(e,t,e.plan,e.session,e.graph,!1,`progress without units`);let u=i.end;a&&a.perUnit>0&&i.status===`started`&&(u=t.at+Math.round(Math.max(0,l-c)*a.perUnit/s*1e3));let d=u-i.end,f=pp(e.plan,i.uuid,e=>({...e,progress:{...e.progress||{},done:c,of:l,at:t.at},end:u,passiveUntil:e.passiveUntil!==null&&e.passiveUntil!==void 0?e.passiveUntil+d:e.passiveUntil,timer:e.timer?{...e.timer,firesAt:e.timer.firesAt+d}:e.timer}));return Math.abs(d)>n?$(e,t,lm(f,i,d),e.session,e.graph,!0,`'${i.title}' is running ${om(d)} (${c}/${l} units)`):$(e,t,f,e.session,e.graph,!1,`'${i.title}' progress ${c}/${l}`)}function hm(e,t){let n=sm(e,t);if(!n)return cm(e,t);let{item:r}=n,i=t.participantId||r.participantId,a=e.plan;if(r.kind!==`appointment`)return a=r.timer?pp(a,r.uuid,e=>({...e,timer:{...e.timer,handledAt:t.at,handledBy:i}})):a,$(e,t,a,e.session,e.graph,!1,`timer of '${r.title}' attended to`);let o=i!==r.participantId;if(o&&(a=mp(a,r.uuid,i)),a=pp(a,r.uuid,{acknowledgedAt:t.at,acknowledgedBy:i,participantId:i}),o){for(let e of Q(a))e.timer&&e.timer.appointmentUuid===r.uuid&&(a=pp(a,e.uuid,e=>({...e,timer:{...e.timer,holder:i}})));return $(e,t,a,e.session,e.graph,!0,`'${r.title}' taken over by ${i}`)}return $(e,t,a,e.session,e.graph,!1,`'${r.title}' acknowledged`)}function gm(e,t){let n=up(e.plan,t.uuid);if(!n)return $(e,t,e.plan,e.session,e.graph,!1,`timer '${t.uuid}' fired (no item)`);let r=e.plan,i=n.item;if(i.timer){if(r=pp(r,i.uuid,e=>({...e,timer:{...e.timer,fired:!0,firedAt:t.at}})),i.timer.appointmentUuid){let e=up(r,i.timer.appointmentUuid);e&&(r=pp(r,e.item.uuid,{timerFiredAt:t.at}))}}else r=pp(r,i.uuid,{timerFiredAt:t.at});return $(e,t,r,e.session,e.graph,!1,`timer for '${i.title}' fired`)}function _m(e,t,n){let r={...e.session,startTime:t.at,now:t.at,participants:(e.session.participants||[]).filter(e=>!e.placeholder)},i=(e.session.participants||[]).filter(e=>e.placeholder).map(e=>e.id),a={...e.plan,status:`running`,mode:`online`,lanes:e.plan.lanes.filter(e=>!i.includes(e.participantId))},o=t.at-(e.plan.startTime??t.at),s=`session started`;return Math.abs(o)>n&&(s+=` ${om(o)}`),i.length&&(s+=`; placeholder lane(s) removed: ${i.join(`, `)}`),$(e,t,a,r,e.graph,!0,s)}function eh(e,t){let n=function(e){let t=e.payload&&typeof e.payload==`object`?e.payload:{},n=t.id||e.participantId;if(!n)throw Error(`applyEvent(participantJoined): participantId or payload.id required`);let r={...t,id:n};return delete r.placeholder,r}(t),r=e.session.participants||[],i=r.find(e=>e.id===n.id);if(i){if(!i.leftAt)return $(e,t,e.plan,e.session,e.graph,!1,`${n.id} is already in the session`);let a=[...i.availability||[],[t.at,null]],o={...e.session,participants:r.map(e=>e===i?{...e,...n,availability:a,leftAt:null}:e)};return $(e,t,hp(e.plan,n.id),o,e.graph,!0,`${n.id} rejoined`)}let a=r.filter(e=>e.placeholder);if(a.length){let i=a.map(e=>({ph:e,d:function(e,t){let n=dl(e),r=dl(t),i=Math.abs(n.speed-r.speed)*10;n.role!==r.role&&(i+=100);let a=n.capabilities?new Set(n.capabilities):null,o=r.capabilities?new Set(r.capabilities):null;if(a===null!=(o===null))i+=5;else if(a&&o){for(let e of a)o.has(e)||(i+=1);for(let e of o)a.has(e)||(i+=1)}return i}(n,e)})).sort((e,t)=>e.d-t.d||(e.ph.id<t.ph.id?-1:1))[0].ph,o={...i,...n,placeholder:!1},s={...e.session,participants:r.map(e=>e===i?o:e)},c=function(e,t,n){let r=e=>e===t?n:e,i=e.lanes.map(e=>({...e,participantId:r(e.participantId),items:e.items.map(e=>({...e,participantId:r(e.participantId),inputsFrom:(e.inputsFrom||[]).map(e=>({...e,participantId:r(e.participantId)})),outputsTo:(e.outputsTo||[]).map(e=>({...e,participantId:r(e.participantId)})),timer:e.timer?{...e.timer,holder:r(e.timer.holder)}:e.timer}))})),a=e.report&&e.report.loads?Object.fromEntries(Object.entries(e.report.loads).map(([e,t])=>[r(e),t])):void 0,o=e.diff?e.diff.map(e=>({...e,participantId:r(e.participantId)})):e.diff;return{...e,lanes:i,diff:o,report:e.report?{...e.report,loads:a}:e.report}}(e.plan,i.id,n.id),l=dl(o),u=dl(i),d=l.speed===u.speed&&l.role===u.role;return $(e,t,c,s,e.graph,!d,d?`${n.id} took over placeholder lane ${i.id}`:`${n.id} took over placeholder lane ${i.id} with a different profile`)}let o={...e.session,participants:[...r,n]};return $(e,t,hp(e.plan,n.id),o,e.graph,!0,`${n.id} joined`)}function th(e,t){let n=e.session.participants||[],r=n.find(e=>e.id===t.participantId);if(!r)throw Error(`applyEvent(participantLeft): unknown participant '${t.participantId}'`);let i={...e.session,participants:n.map(e=>e===r?{...e,availability:function(e,t){let n=e||[[null,null]],r=[];for(let[e,i]of n)e!==null&&e>=t||r.push([e,i===null||i>t?t:i]);return r}(e.availability,t.at),leftAt:t.at}:e)};return $(e,t,e.plan,i,e.graph,!0,`${r.id} left`)}function nh(e,t){let n=e.session.participants||[],r=n.find(e=>e.id===t.participantId);if(!r)throw Error(`applyEvent(participantPaused): unknown participant '${t.participantId}'`);let i=t.payload||{},a=i.durationSeconds??i.duration??t.units??300,o={...e.session,participants:n.map(e=>e===r?{...e,availability:function(e,t,n){let r=e||[[null,null]],i=[];for(let[e,a]of r){let r=e===null?-1/0:e,o=a===null?1/0:a;o<=t||r>=n?i.push([e,a]):(r<t&&i.push([e,t]),o>n&&i.push([n,a]))}return i}(e.availability,t.at,t.at+a*1e3)}:e)};return $(e,t,e.plan,o,e.graph,!0,`${r.id} paused for ${Math.round(a/60)} min`)}function rh(e,t){let n=t.payload||{},r=n.dishId||n.dish,i=n.serveTime??n.at,a=(e.session.dishes||[]).find(e=>e.id===r);if(!a||!(i>0))throw Error(`applyEvent(deadlineChanged): unknown dish '${r}' or serve time`);let o=i-a.serveTime,s={...e.session,dishes:e.session.dishes.map(e=>e===a?{...e,serveTime:i}:e)},c={};for(let[t,n]of Object.entries(e.graph.tasks))c[t]=n.kind===`sink`&&n.dishId===r&&n.serveWindow?{...n,serveWindow:{...n.serveWindow,earliest:n.serveWindow.earliest+o,latest:n.serveWindow.latest+o,...Number.isFinite(n.serveWindow.target)?{target:n.serveWindow.target+o}:{}}}:n;let l={...e.graph,tasks:c,dishes:e.graph.dishes.map(e=>e.id===r?{...e,serveTime:e.serveTime+o}:e)};return $(e,t,e.plan,s,l,!0,`serve time of ${r} moved ${om(o)}`)}function ih(e,t){let n=t.payload||{},r=n.inventory?er(e.session.inventory||{tools:[],appliances:[],stations:[],holding:[],cleaning:{}},n.inventory):e.session.inventory,i={...e.session,inventory:r};return $(e,t,e.plan,i,e.graph,!0,n.reason||`resources changed`)}function ah(e,t){if(!t||typeof t.type!=`string`)throw Error(`applyEvent: event.type required`);if(!(t.at>0))throw Error(`applyEvent(${t.type}): event.at (epoch ms) required`);let n=cp(e.session).replanThresholdSeconds*1e3;switch(t.type){case`taskStarted`:return dm(e,t,n);case`taskDone`:return fm(e,t,n);case`taskPaused`:return pm(e,t);case`taskProgress`:return mm(e,t,n);case`appointmentAcknowledged`:return hm(e,t);case`timerFired`:return gm(e,t);case`sessionStarted`:return _m(e,t,n);case`participantJoined`:return eh(e,t);case`participantLeft`:return th(e,t);case`participantPaused`:return nh(e,t);case`deadlineChanged`:return rh(e,t);case`resourceChanged`:return ih(e,t);default:throw Error(`applyEvent: unknown event type '${t.type}'`)}}var oh=12e4;function sh(e){return e.status===`done`||e.status===`started`||e.status===`paused`}function ch(e){return(e.kind===`work`||e.kind===`resume`||e.kind===`appointment`||e.kind===`cleaning`)&&!/@done$|@check\d+$|@blocked$/.test(e.uuid)}function lh(e,t,n,r,i=null){let a=[...t,...n];if(a.length<2||!a.every(e=>e.units&&Number.isFinite(e.units.from)))return null;let o=[];for(let n of t)n.status===`done`?o.push({from:n.units.from,to:n.units.to,participantId:n.participantId,start:n.actualStart??n.start,activeEnd:n.actualEnd??n.end}):n.status===`started`&&o.push({from:n.units.from,to:n.units.to,participantId:n.participantId,start:n.actualStart??n.start,activeEnd:r+em(e,n,r)*1e3});let s=i??(t.find(e=>e.status===`started`)||t[0]).participantId,c=Math.max(r,...o.filter(e=>e.participantId===s).map(e=>e.activeEnd));for(let e of n.slice().sort((e,t)=>e.units.from-t.units.from)){let t=e.end-e.start;o.push({from:e.units.from,to:e.units.to,participantId:s,start:c,activeEnd:c+t}),c+=t}return o.sort((e,t)=>e.from-t.from)}function uh(e,t,n,r,i=null){let a=n+r*1e3,o=e=>sp.has(e.kind)&&e.status===`planned`&&e.start<=a,s=new Map(Q(e).filter(e=>sp.has(e.kind)).map(e=>[e.uuid,e])),c=new Map(Q(t).filter(e=>sp.has(e.kind)).map(e=>[e.uuid,e])),l=new Map,u=(e,t)=>{l.has(e)||l.set(e,[]),l.get(e).push(t)};for(let e of c.values()){if(!o(e))continue;let t=s.get(e.uuid);if(!t)u(e.participantId,{uuid:e.uuid,field:`added`,from:null,to:e.participantId,title:e.title,reason:i});else if(t.status===`planned`){if(t.participantId!==e.participantId){let n={uuid:e.uuid,field:`participantId`,from:t.participantId,to:e.participantId,title:e.title,reason:i};u(e.participantId,n),u(t.participantId,n)}Math.abs(t.start-e.start)>oh&&u(e.participantId,{uuid:e.uuid,field:`start`,from:t.start,to:e.start,title:e.title,reason:i}),t.kind!==e.kind&&u(e.participantId,{uuid:e.uuid,field:`kind`,from:t.kind,to:e.kind,title:e.title,reason:i})}}for(let e of s.values())o(e)&&!c.has(e.uuid)&&u(e.participantId,{uuid:e.uuid,field:`removed`,from:e.participantId,to:null,title:e.title,reason:i});return[...l.entries()].sort((e,t)=>e[0]<t[0]?-1:1).map(([e,t])=>({participantId:e,changes:t}))}function dh(e,{pending:t,held:n}){let r=new Map;for(let t of e.lanes)for(let e of t.items)r.set(e.uuid,{it:e,lane:t});for(let e of t){let t=r.get(e.uuid);t&&e.acknowledgedAt&&t.it.participantId===e.participantId&&t.it.status===`planned`&&!t.it.acknowledgedAt&&(t.lane.items=t.lane.items.map(n=>n===t.it?{...n,acknowledgedAt:e.acknowledgedAt,acknowledgedBy:e.acknowledgedBy}:n))}for(let t of n){if(r.has(t.uuid))continue;let n=e.lanes.find(e=>e.participantId===t.participantId);n||(n={participantId:t.participantId,items:[],report:{load:0,expectedLoad:0,switches:0,longestLopsidedIdle:0,timersHeld:0}},e.lanes.push(n)),n.items.push(t)}}function fh(e,t){let n=cp(e.session),r=e.plan,{frozen:i,graph:a,paused:o}=function(e,t){let n=Q(e.plan).filter(e=>ch(e)&&sh(e)),r=new Map;for(let e of n)r.has(e.taskId)||r.set(e.taskId,[]),r.get(e.taskId).push(e);let i={done:[],running:[]},a=new Map,o={...e.graph.tasks},s=e=>[...new Map(e.flatMap(e=>e.tools||[]).map(e=>[e.instanceId,e])).values()];for(let[n,c]of r){let r=e.graph.tasks[n],l=c.filter(e=>e.status===`started`),u=c.filter(e=>e.status===`paused`),d=c.filter(e=>e.status===`done`),f=Q(e.plan).filter(e=>e.taskId===n&&ch(e)&&e.status===`planned`);if(l.length){let r=l[0],a=l.reduce((n,r)=>n+em(e,r,t),0)+f.reduce((e,t)=>e+(t.end-t.start)/1e3,0),o={taskId:n,participantId:r.participantId,start:Math.min(...c.map(e=>e.actualStart??e.start)),remainingActive:a,tools:s([...c,...f])},u=lh(e,c,f,t);u&&(o.chunks=u),i.running.push(o)}else if(u.length&&r){let e=u[0],t=e.progress&&e.progress.remainingActive!==void 0?e.progress.remainingActive:(e.end-e.start)/1e3,i=e.progress&&e.progress.done!==null&&e.progress.done!==void 0?Math.max(1,e.progress.of-e.progress.done):r.units,s=r.resumeCost??20;o[n]={...r,active:t+s,units:i,title:r.title,resumeOf:e.uuid},a.set(n,u)}else if(d.length){if(f.length){let r={taskId:n,participantId:d[0].participantId,start:Math.min(...d.map(e=>e.actualStart??e.start)),remainingActive:f.reduce((e,t)=>e+(t.end-t.start)/1e3,0),tools:s([...c,...f])},a=lh(e,c,f,t,d[0].participantId);a&&(r.chunks=a),i.running.push(r)}else i.done.push({taskId:n,participantId:d[0].participantId,start:Math.min(...d.map(e=>e.actualStart??e.start)),end:Math.max(...d.map(e=>e.passiveUntil??e.actualEnd??e.end)),tools:s(d)})}}return{frozen:i,graph:{...e.graph,tasks:o},paused:a}}(e,t),s=function(e,t,n){let r=cp(e.session),i=(r.leadSeconds+r.reactionSeconds)*1e3,a=Q(e.plan).filter(e=>e.kind===`appointment`&&e.status===`planned`&&(e.acknowledgedAt||nm(e)<=n+i)),o=[];for(let r of a){if(e.graph.tasks[r.uuid])continue;let i=t.done.find(e=>e.taskId===r.taskId);if(!i||i.end>n)continue;let a=Math.max(0,n-r.start);o.push(a>0?{...r,start:r.start+a,end:r.end+a}:r)}return{pending:a,held:o}}(e,i,t);i.appointments=s.held.map(e=>({uuid:e.uuid,participantId:e.participantId,start:e.start,end:e.end}));for(let n of Q(r))n.status===`started`&&sp.has(n.kind)&&!ch(n)&&i.appointments.push({uuid:n.uuid,participantId:n.participantId,start:t,end:t+em(e,n,t)*1e3});let c=Q(r).filter(e=>e.status===`done`||e.status===`started`),l=t+n.stabilityHorizonSeconds*1e3,u={};for(let e of Q(r))!sp.has(e.kind)||e.start>l||e.status!==`planned`&&e.status!==`paused`||(u[e.uuid]=e.participantId,u[e.taskId]===void 0&&(u[e.taskId]=e.participantId));let d={...e.session,now:t},f=r?.report?.targets||{},p=_f(a,d,{previousPlan:r,frozen:i,now:t,mode:`online`,status:`running`,preferAssignments:u,_targetLead:f.lead,_notBefore:f.notBefore,freshChoice:r?.report?.freshChoice});p.startTime=e.session.startTime??p.startTime;for(let e of p.lanes)e.items=e.items.map(e=>{let t=o.get(e.taskId);if(!t||e.kind!==`work`&&e.kind!==`resume`)return e;let n=t[0],r=Q(p).filter(t=>t.taskId===e.taskId&&(t.kind===`work`||t.kind===`resume`)),i=r.length===1?n.uuid:e.uuid,a=n.units?n.units.from-1:0,s=r.length===1?n.units:e.units&&n.units?{from:e.units.from+a,to:e.units.to+a,of:n.units.of}:e.units;return{...e,uuid:i,kind:`resume`,status:`paused`,actualStart:n.actualStart,pausedAt:n.pausedAt,progress:n.progress,plannedStart:n.plannedStart??n.start,plannedEnd:n.plannedEnd??n.end,instructions:n.instructions,units:s}});let m=new Set(Q(p).filter(e=>e.status===`paused`).map(e=>e.taskId));for(let[e,t]of o)m.has(e)||c.push(...t);let h=new Map(p.lanes.map(e=>[e.participantId,e])),g=new Set(Q(p).map(e=>e.uuid)),_=new Map(Q(p).filter(e=>e.kind===`appointment`).map(e=>[e.appointmentFor||e.taskId,e]));for(let e of c){if(g.has(e.uuid))continue;let t=e,n=t.timer&&(t.kind===`work`||t.kind===`resume`)?_.get(t.taskId):null;n&&(t={...t,timer:{...t.timer,appointmentUuid:n.uuid,holder:n.participantId}});let r=h.get(t.participantId);r||(r={participantId:t.participantId,items:[],report:{load:0,expectedLoad:0,switches:0,longestLopsidedIdle:0,timersHeld:0}},p.lanes.push(r),h.set(t.participantId,r)),r.items.push(t)}dh(p,s);for(let e of p.lanes)e.items=dp(e.items);let v=Q(p).map(e=>e.passiveUntil||e.end);v.length&&(p.endTime=Math.max(...v)),p.diagnostics=p.diagnostics.filter(e=>e.code!==`INVARIANT`);let y=pu(p,e.graph,{minPassive:n.minAppointmentPassiveSeconds});y.length&&p.diagnostics.push({code:`INVARIANT`,message:y.slice(0,5).join(`; `),count:y.length});let b=uh(r,p,t,n.stabilityHorizonSeconds,e.lastReason);p.diff=b;let x=Object.fromEntries(Q(p).filter(sh).map(e=>[e.uuid,e]));return{state:{...e,plan:p,frozen:x},plan:p,diff:b}}var ph=1/0,mh=10;function hh(e){if(!e)return null;let t=e.context||{};return{dish:t.dish||e.dishId,station:t.station||`counter`,tool:t.tool||null,task:e.taskId,soil:null}}function gh(e,t){return e.lanes.find(e=>e.participantId===t)||null}function _h(e,t){return!e.availability||e.availability.some(([e,n])=>(e===null||e<=t)&&(n===null||t<n))}function eg(e,t){return e?e.items.filter(e=>e.timer&&(e.kind===`work`||e.kind===`resume`)&&e.status===`done`&&e.passiveUntil>t).length:0}function tg(e,t,n){if(!t)return 0;if(t.urgency===`critical`)return ph;let r=e.graph.tasks[t.taskId],i=r&&r.resumeCost!==void 0&&r.resumeCost!==null?r.resumeCost:20,a=t.preemptible||r&&r.preemptible||`never`;if(a===`anywhere`)return i;if(a===`units`){let a=lp(e.session,t.participantId),o=a&&a.speed>0?a.speed:1,s=r&&r.perUnit>0?r.perUnit/o:0;if(s<=0)return i;let c=s-Math.max(0,(n-(t.resumedAt??t.actualStart??t.start))/1e3)%s;return i+(c>=s-1e-9?0:c)}return ph}function ng(e,t){let n=cp(e.session),r=(n.leadSeconds+n.reactionSeconds)*1e3,i=Q(e.plan),a=new Set(i.map(e=>e.uuid)),o=[],s=(n,i,a)=>{if(!(a>t+r)&&!((n.window?n.window.latest:n.end)+18e5<t)){if(i){let r=gp(gh(e.plan,i),t);if(!r||r.uuid===n.uuid||tm(e,r,t)<=a)return}o.push({item:n,uuid:n.uuid,opensAt:a,holder:i||null,target:function(e,t,n){let r=typeof t==`string`?(up(e.plan,t)||{}).item:t;if(!r)return null;let i=cp(e.session),a=nm(r),o=r.kind===`appointment`?r.participantId:r.timer&&r.timer.holder||r.participantId;if(o){let t=gp(gh(e.plan,o),n);if(!t||t.uuid===r.uuid||tm(e,t,n)<=a)return{participantId:o,cost:0,preempts:null}}let s=hh(r),c=null;for(let t of e.session.participants||[]){let a=lp(e.session,t.id);if(!a||a.role===`spectator`||a.placeholder||a.leftAt||!_h(a,n))continue;let o=gh(e.plan,a.id),l=gp(o,n),u=ru(hh(l),s,i.switchMatrix);u+=tg(e,l,n),u+=mh*eg(o,n),u+=0;let d={participantId:a.id,cost:u,preempts:l&&l.uuid!==r.uuid?l.uuid:null};(!c||d.cost<c.cost||d.cost===c.cost&&d.participantId<c.participantId)&&(c=d)}return!c||c.cost===ph?{participantId:null,cost:ph,preempts:null,broadcast:!0}:c}(e,n,t)})}};for(let e of i)if(e.kind===`appointment`){if(e.status!==`planned`||e.acknowledgedAt)continue;s(e,e.participantId,nm(e))}else if((e.kind===`work`||e.kind===`resume`)&&e.timer&&e.status===`done`){if(e.timer.appointmentUuid&&a.has(e.timer.appointmentUuid)||e.timer.handledAt)continue;s(e,e.timer.holder||null,e.timer.firesAt)}return o.sort((e,t)=>e.opensAt-t.opensAt||(e.uuid<t.uuid?-1:1))}function rg(e){let t=new Date(e);return`${String(t.getUTCHours()).padStart(2,`0`)}:${String(t.getUTCMinutes()).padStart(2,`0`)}`}function ig(e){let t=Math.max(1e-9,e()),n=e();return Math.sqrt(-2*Math.log(t))*Math.cos(2*Math.PI*n)}var ag=new Set([`work`,`cleaning`,`resume`,`appointment`,`check`]);function og(e,t=e.onTick){let{session:n,catalogue:r,graph:i}=e,a=function(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}(e.seed??42),o=e.speedNoise??.25,s=e.lateStartProbability??.1,c=e.tick??5e3,l=[],u=[],d=(t,n)=>{l.push(`${rg(t)} ${n}`),u.push({at:t,text:n}),e.verbose&&console.log(`${rg(t)} ${n}`)},f=op(n,r,{graph:i,draft:e.draft}),p=f.plan,m=n.startTime??p.startTime,h=m;f=ah(f,{type:`sessionStarted`,at:h}).state,f=fh(f,h).state;let g=1,_=0,v=1,y=!1,b=m,x=new Map;for(let e of f.plan.lanes)x.set(e.participantId,{current:null,delayUntil:0,paused:null});let S=()=>f.plan.lanes.every(e=>e.items.filter(e=>ag.has(e.kind)).every(e=>e.status===`done`)),C=new Map;for(let e of f.graph?.edges||[])e.kind===`stream`&&(C.has(e.to)||C.set(e.to,new Map),C.get(e.to).set(e.from,e));let w=e=>f.plan.lanes.flatMap(e=>e.items).filter(t=>t.taskId===e&&ag.has(t.kind)),T=(e,t)=>{let n=f.graph?.tasks?.[e]?.units||1;for(let r of w(e)){let e=r.units?r.units.from:1,i=r.units?r.units.to:n;if(e>t)continue;let a=Math.min(t,i)-e+1;if(r.status===`done`)continue;if(r.status!==`started`)return!1;let o=[...x.values()].find(e=>e.current&&e.current.uuid===r.uuid)?.current;if(!o||!o.dur||Math.floor((i-e+1)*(h-o.startedAt)/o.dur)<a)return!1}return!0},E=(e,t=h)=>{let n=C.get(e.taskId);return(e.dependencies||[]).every(e=>{let r=w(e);if(r.length===0)return!0;if(n?.has(e)){let t=n.get(e);return t.units?r.some(e=>e.status===`started`||e.status===`done`)&&T(e,t.units.from+1):r.some(e=>e.status===`started`||e.status===`done`)}return r.every(e=>e.status===`done`&&(!e.passiveUntil||(e.actualEnd||e.end)+(e.passiveUntil-e.end||0)<=t))})},D=new Map,O=e=>{for(let[t,n]of C.get(e)||[]){let r=w(t);if(n.units&&n.units.to<n.units.of){if(!T(t,n.units.to))return D.delete(`${e}<${t}`),!0;let r=`${e}<${t}`;if(D.has(r)||D.set(r,h),D.get(r)+(f.graph.tasks[e]?.perUnit||0)*1e3>h)return!0;continue}let i=n.units?n.ffLag+(f.graph.tasks[t]?.perUnit||0)*(n.units.of-n.units.to):n.ffLag||0;if(r.some(e=>e.status!==`done`)||r.some(e=>(e.actualEnd||e.end)+i*1e3>h))return!0}return!1},k=e=>{let t=e.after,n=f.plan.lanes.flatMap(e=>e.items).find(e=>e.uuid===t.uuid);if(!n)return e.start;if(!n.actualStart)return h>=t.until+6e5?e.start:1/0;let r=Math.max(1,n.end-n.start),i=x.get(n.participantId)?.current,a=n.actualEnd?n.actualEnd-n.actualStart:i&&i.uuid===n.uuid?i.finishAt-n.actualStart:r;return n.actualStart+(t.until-n.start)*(a/r)+1e4},A=e=>{let t=f.graph?.tasks?.[e.taskId],n=Math.max(1e3,e.end-e.start);if(!t||!C.has(e.taskId)||e.kind!==`work`)return n;let r=e.units?e.units.to-e.units.from+1:t.units,i=t.timeModel===`per-unit`&&t.units>0?(t.perUnit||0)*r:t.units>0?(t.active||0)*(r/t.units):t.active||0;return Math.max(1e3,Math.min(n,i*1e3))},j=e=>{v++;let t=ah(f,e);if(f=t.state,t.ignored)d(h,t.reason);else if(t.replanNeeded){let e=fh(f,h);f=e.state,g++,d(h,`replan: ${t.reason||`drift`}; ${e.diff?e.diff.reduce((e,t)=>e+t.changes.length,0):0} change(s)`)}},M=e=>f.plan.lanes.some(t=>t.items.some(t=>t.uuid===e)),ee=(e.maxSimHours??8)*3600*1e3,N=e=>(n.participants.find(t=>t.id===e)||{}).name||e,te=()=>{for(let[e,t]of x){if(!t.current||!t.current.startsAt||t.current.startsAt>h)continue;let n=t.current.uuid;t.current.startsAt=null,M(n)?j({type:`taskStarted`,at:h,participantId:e,uuid:n}):t.current=null}for(let[e,t]of x)if(t.current&&!t.current.startsAt&&t.current.finishAt<=h&&!(t.current.taskId&&O(t.current.taskId))){let n=t.current.uuid;d(h,`${N(e)} done: ${t.current.title}`),t.current=null,M(n)&&j({type:`taskDone`,at:h,participantId:e,uuid:n})}let e=new Map(((f.session?.inventory??n.inventory??_n()).stations??[]).map(e=>[e.type,Math.max(1,Number(e.count)||1)])),t=t=>{let n=f.graph?.tasks?.[t.taskId];if(t.kind===`cleaning`)return e.has(t.context?.station)?t.context.station:null;if(!n||n.gather||n.setUp||n.putBack)return null;let r=t.context?.station;return r&&e.has(r)?r:null},r=(e,t)=>[...x].filter(([n,r])=>n!==t&&r.current&&r.current.place===e).length,i=new Set([...C].flatMap(([e,t])=>[...t.keys()].map(t=>`${t}>${e}`))),c=(e,t)=>[...x].some(([n,r])=>n!==t&&r.current&&r.current.item&&!fu(r.current.item,e,i)&&(r.current.tools||[]).some(t=>(e.tools||[]).some(e=>e.instanceId===t.instanceId))),l=new Set;for(;;){let n=ng(f,h).find(e=>!l.has(e.uuid));if(!n)break;l.add(n.uuid);let i=n.target;if(!i||!i.participantId)continue;let a=x.get(i.participantId);if(a&&(i.preempts&&a.current&&a.current.uuid===i.preempts&&(d(h,`INTERRUPT ${N(i.participantId)}: pause '${a.current.title}' for '${n.item.title}'`),_++,j({type:`taskPaused`,at:h,participantId:i.participantId,uuid:a.current.uuid,units:a.current.unitsDone(h)}),a.current=null),!a.current)){if(!M(n.item.uuid))continue;let o=t(n.item);if(o&&r(o,i.participantId)>=e.get(o)||!E(n.item,Math.max(h,n.opensAt))||(j({type:`appointmentAcknowledged`,at:h,participantId:i.participantId,uuid:n.item.uuid}),!M(n.item.uuid)))continue;let s=Math.max(h,n.opensAt);s<=h&&j({type:`taskStarted`,at:h,participantId:i.participantId,uuid:n.item.uuid});let c=Math.max(5e3,n.item.end-n.item.start);a.current={uuid:n.item.uuid,title:n.item.title,startsAt:s>h?s:null,finishAt:s+c,place:o,tools:n.item.tools||[],item:n.item,unitsDone:()=>null},d(h,`${N(i.participantId)} handles appointment: ${n.item.title}`)}}let u=(e,t)=>{let n=(f.graph?.edges||[]).filter(t=>t.to===e.taskId).map(e=>e.from);return f.plan.lanes.flatMap(e=>e.items).some(r=>n.includes(r.taskId)&&(r.tools||[]).some(n=>n.type===t&&(e.tools||[]).some(e=>e.instanceId===n.instanceId)))},p=e=>{if(e.kind!==`work`&&e.kind!==`cleaning`)return!1;let t=f.graph?.tasks?.[e.taskId];if(e.kind===`cleaning`){let t=String(e.uuid).replace(/^clean:/,``).replace(/:\d+$/,``);return f.plan.lanes.every(n=>n.items.every(n=>n===e||n.status===`done`||!(n.tools||[]).some(e=>e.instanceId===t)||n.start>=e.start))}if(!t||Number.isFinite(t.hold)||Number.isFinite(t.releaseLead)||t.gather||(t.passive||0)>0||t.appliance)return!1;let n=new Set((e.tools||[]).map(e=>e.type));return!(t.tools||[]).some(t=>t.mode===`reserved`&&n.has(t.type)&&!u(e,t.type))};for(let n of f.plan.lanes.map(e=>e.participantId)){let i=f.plan.lanes.find(e=>e.participantId===n);if(!i)continue;let l=x.get(i.participantId);if(!l){x.set(i.participantId,{current:null,delayUntil:0});continue}if(l.current||l.delayUntil>h)continue;let u=i.items.filter(e=>ag.has(e.kind)&&e.status!==`done`&&e.status!==`started`).sort((e,t)=>e.start-t.start)[0];if(!u)continue;if(u.after){if(k(u)>h)continue}else if(u.start>h&&!p(u))continue;if(!E(u)||u.kind===`appointment`&&u.window&&u.window.earliest>h)continue;let m=t(u);if(m&&r(m,i.participantId)>=e.get(m)||c(u,i.participantId))continue;if(a()<s&&u.kind!==`appointment`){l.delayUntil=h+(60+Math.floor(a()*120))*1e3,d(h,`${N(i.participantId)} dawdles before: ${u.title}`);continue}let g=A(u),_=Math.max(.4,1+o*ig(a)),v=Math.round(g*_);j({type:`taskStarted`,at:h,participantId:i.participantId,uuid:u.uuid});let y=u.units?u.units.to-u.units.from+1:null,b=h;l.current={uuid:u.uuid,taskId:u.taskId,place:m,tools:u.tools||[],item:u,title:u.title,finishAt:h+v,startedAt:b,dur:v,unitsDone:e=>y?Math.min(y,Math.floor(y*(e-b)/v)):null},d(h,`${N(i.participantId)} starts: ${u.title} (${Math.round(v/6e4)} min)`)}},P=()=>y?!1:h-m>=ee||(te(),t&&t(h,f,l),S())?(y=!0,!1):(h+=c,!0),ne=()=>sg(f.plan,n,{interrupts:_,replans:g,events:v,simEnd:h}),F=()=>({now:h,clock:b,state:f,log:l,entries:u,done:y,finished:S(),metrics:ne()});return{step(e){for(b+=Math.max(0,e||0);!y&&h<b&&P(););return F()},run(){for(;P(););return b=h,F()},result(){return{events:f.events||[],finalPlan:f.plan,draftPlan:p,metrics:ne(),log:l,finished:S(),stuckAt:S()?[]:f.plan.lanes.map(e=>e.items.filter(e=>ag.has(e.kind)&&e.status!==`done`).sort((e,t)=>e.start-t.start)[0]).filter(Boolean).map(e=>`${N(e.participantId)}: '${e.title}' (${e.uuid}, ${e.status}, planned ${rg(e.start)})`)}},get state(){return f},get now(){return h},get clock(){return b},get done(){return y},get finished(){return S()},get log(){return l},get entries(){return u},get metrics(){return ne()},get counters(){return{replans:g,interrupts:_,events:v}},tick:c,startTime:m,draftPlan:p}}function sg(e,t,n={}){let r={};for(let t of e.dishes||[]){let n=Array.isArray(t.readyBy)&&t.fresh&&t.fresh.afterServing&&t.fresh.choice===`first`?new Set(t.readyBy):null,i=e.lanes.flatMap(e=>e.items).filter(e=>e.dishId===t.dishId&&ag.has(e.kind)&&e.kind!==`cleaning`&&(!n||n.has(e.taskId))),a=i.length?Math.max(...i.map(e=>e.actualEnd||e.end)):null;r[t.dishId]=a===null?null:Math.round((a-t.serveTarget)/1e3)}let i=e.lanes.flatMap(e=>e.items).filter(e=>e.kind===`blocked`).reduce((e,t)=>e+(t.end-t.start)/1e3,0),a=Math.max(0,...e.lanes.map(e=>e.report&&e.report.longestLopsidedIdle||0));return{lateness:r,interrupts:n.interrupts||0,replans:n.replans||0,events:n.events||0,fairness:e.report?e.report.fairness:null,blockedSeconds:Math.round(i),idleLopsided:a,simEnd:n.simEnd||null}}function cg({recipes:e,operationsXml:t,session:n,DOMParser:r,planOptions:i={}}){let a=la(t,{DOMParser:r}),o={};for(let[t,n]of Object.entries(e))o[t]=ui(n,{DOMParser:r,id:t});let s=(n.dishes||[]).map((e,t)=>{let n=e.recipe||o[e.recipeId];if(!n)throw Error(`Recipe '${e.recipeId}' not provided`);return{...e,id:e.id||`${e.recipeId}${t>0?`-${t+1}`:``}`,recipe:n}}),c={...n,dishes:s,inventory:n.inventory||_n()},l=sl(c,a);return{catalogue:a,graph:l,plan:_f(l,c,i),session:c}}var lg=`<?xml version="1.0" encoding="UTF-8"?>
<!--
  Operation catalogue, version 2 (operations.xsd). Every attribute is set deliberately; see SCHEDULING.spec.md §3
  and §10.2 for the meaning of each one.

  Time model: the client's \`timeline\` functions were \`K * scale\` (per-unit: active 0, per-unit K), \`K * sqrt(scale)\`
  (sub-linear: active 0, per-unit K) or a constant (fixed). With units = 1 every operation takes the same time as
  before. Passive parts come from the task's options (passive-from) or a constant.
-->
<operations xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="operations.xsd">

    <!-- ===== Preparation ===== -->

    <operation name="measure" min-inputs="1" max-inputs="2" min-outputs="1" max-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1.2">
        <title>Measure</title>
        <options>
            <option name="amount" type="numeric" required="true"/>
        </options>
        <timeline model="sub-linear" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="crumble" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Crumble</title>
        <timeline model="per-unit" active="20" per-unit="5" passive="0"/>
    </operation>

    <operation name="separate" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="wash" station="counter" tedium="1">
        <title>Separate</title>
        <timeline model="per-unit" active="60" per-unit="15" passive="0"/>
    </operation>

    <operation name="grate" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="counter" tedium="1.3">
        <title>Grate</title>
        <timeline model="per-unit" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="slice" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1" requires="knife">
        <title>Slice</title>
        <options>
            <option name="parts" type="numeric" required="true"/>
        </options>
        <timeline model="sub-linear" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="peel" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1" requires="knife">
        <title>Peel</title>
        <timeline model="per-unit" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="split" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1" expand="split">
        <title>Split</title>
        <options>
            <option name="parts" type="numeric" required="false"/>
            <option name="unit-size" type="numeric" required="false" default-unit="grams"/>
        </options>
        <timeline model="per-unit" active="30" per-unit="3" passive="0"/>
    </operation>

    <!-- ===== Mixing ===== -->

    <operation name="mix" min-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="wash" station="counter" tedium="1">
        <title>Mix</title>
        <timeline model="sub-linear" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="incorporate" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="wash" station="counter" tedium="1">
        <title>Mix</title>
        <timeline model="per-unit" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="mix-in-steps" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="wash" station="counter" tedium="1">
        <title>Mix in steps</title>
        <options>
            <option name="task-size" type="numeric" required="false" default-unit="deciliters"/>
        </options>
        <timeline model="per-unit" active="0" per-unit="10" passive="0"/>
    </operation>

    <operation name="beat" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="wash" station="counter" tedium="1">
        <title>Beat</title>
        <timeline model="per-unit" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="whip" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="wash" station="counter" tedium="1">
        <title>Whip</title>
        <timeline model="per-unit" active="0" per-unit="300" passive="0"/>
    </operation>

    <operation name="cream" min-inputs="2" min-outputs="1" requires-tools="true"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="wash" station="counter" tedium="1">
        <title>Cream</title>
        <timeline model="per-unit" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="fold" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="wash" station="counter" tedium="1">
        <title>Fold</title>
        <timeline model="sub-linear" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="stir" min-inputs="1" max-inputs="1" min-outputs="1" requires-tools="true"
               attention="attended" divisible="units" min-chunk="180" preemptible="anywhere" resume-cost="20" soil="rinse" station="bar" tedium="1">
        <title>Stir</title>
        <timeline model="per-unit" active="20" per-unit="5" passive="0"/>
    </operation>

    <operation name="muddle" min-inputs="1" min-outputs="1" requires-tools="true"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="bar" tedium="1">
        <title>Muddle</title>
        <timeline model="per-unit" active="0" per-unit="30" passive="0"/>
    </operation>

    <!-- ===== Heat ===== -->

    <operation name="heat" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="rinse" station="hob" tedium="1" requires="hot-pan">
        <title>Heat</title>
        <options>
            <option name="temperature" type="numeric" required="false" default-unit="celsius"/>
            <option name="duration" type="numeric" required="false" default-unit="seconds"/>
        </options>
        <timeline model="fixed" active="30" passive="0" passive-from="formula:heat"/>
        <completion urgency="timed" early="0" late="300" duration="30"/>
    </operation>

    <operation name="soften" min-inputs="1" max-inputs="1" min-outputs="1" requires-tools="true"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="hob" tedium="1" requires="hot-pan">
        <title>Soften</title>
        <timeline model="sub-linear" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="melt" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="monitored" check-interval="120" check-duration="10" divisible="none" preemptible="never"
               soil="rinse" station="hob" tedium="1" requires="hot-pan">
        <title>Melt</title>
        <timeline model="sub-linear" active="0" per-unit="30" passive="60"/>
        <completion urgency="critical" early="0" late="60" duration="30"/>
    </operation>

    <operation name="boil" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="monitored" check-interval="120" check-duration="10" divisible="none" preemptible="never"
               soil="rinse" station="hob" tedium="1" requires="hot-pan">
        <title>Boil</title>
        <options>
            <option name="duration" type="numeric" required="false" default-unit="minutes"/>
        </options>
        <timeline model="sub-linear" active="0" per-unit="30" passive="200" passive-from="duration"/>
        <completion urgency="critical" early="0" late="60" duration="30"/>
    </operation>

    <operation name="preheat-oven" min-inputs="0" max-inputs="0" min-outputs="1" max-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="none" station="oven" tedium="1" requires="oven">
        <title>Preheat the oven</title>
        <options>
            <option name="temperature" type="numeric" required="true" default-unit="celsius"/>
        </options>
        <timeline model="fixed" active="30" passive="0" passive-from="formula:preheat"/>
        <completion urgency="relaxed" early="0" late="300" duration="30"/>
    </operation>

    <operation name="bake-in-oven" min-inputs="1" max-inputs="1" min-outputs="1" max-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="none" station="oven" tedium="1" requires="oven"
               expand="bake-in-oven">
        <title>Bake</title>
        <options>
            <option name="temperature" type="numeric" required="true" default-unit="celsius"/>
            <option name="duration" type="numeric" required="true" default-unit="minutes"/>
        </options>
        <timeline model="fixed" active="30" passive="0" passive-from="duration"/>
        <completion urgency="critical" early="0" late="60" duration="30"/>
    </operation>

    <operation name="put-into-oven" min-inputs="1" min-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="none" station="oven" tedium="1" requires="oven">
        <title>Put into oven</title>
        <options>
            <option name="duration" type="numeric" required="true" default-unit="minutes"/>
        </options>
        <timeline model="fixed" active="30" passive="0" passive-from="duration"/>
        <completion urgency="critical" early="0" late="60" duration="30"/>
    </operation>

    <operation name="take-out-of-oven" min-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="none" station="oven" tedium="1" requires="oven">
        <title>Take out of oven</title>
        <timeline model="fixed" active="30" passive="0"/>
    </operation>

    <operation name="bake-in-microwave" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Bake</title>
        <options>
            <option name="power" type="numeric" required="false" default-unit="watts"/>
            <option name="duration" type="numeric" required="true" default-unit="seconds"/>
        </options>
        <timeline model="fixed" active="30" passive="0" passive-from="duration"/>
        <completion urgency="critical" early="0" late="60" duration="30"/>
    </operation>

    <!-- ===== Waiting ===== -->

    <operation name="wait" min-inputs="0" max-inputs="0" min-outputs="0" max-outputs="0"
               attention="unattended" divisible="none" preemptible="never" soil="none" station="counter" tedium="1">
        <title>Wait</title>
        <options>
            <option name="duration" type="numeric" required="true" default-unit="seconds"/>
        </options>
        <timeline model="fixed" active="0" passive="0" passive-from="duration"/>
        <completion urgency="relaxed" early="0" late="300" duration="30"/>
    </operation>

    <operation name="raise" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Raise</title>
        <options>
            <option name="duration" type="numeric" required="true" default-unit="seconds"/>
            <option name="multiplier" type="numeric" required="false" default-unit="percent"/>
            <option name="temperature" type="numeric" required="false" default-unit="celsius"/>
        </options>
        <timeline model="fixed" active="60" passive="0" passive-from="duration"/>
        <completion urgency="timed" early="0" late="300" duration="30"/>
    </operation>

    <operation name="chill" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="rinse" station="fridge" tedium="1">
        <title>Chill</title>
        <options>
            <option name="duration" type="numeric" required="true" default-unit="hours"/>
        </options>
        <timeline model="sub-linear" active="0" per-unit="30" passive="0" passive-from="duration"/>
        <completion urgency="timed" early="0" late="300" duration="30"/>
    </operation>

    <operation name="soak" min-inputs="1" min-outputs="1"
               attention="unattended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Soak</title>
        <options>
            <option name="duration" type="numeric" required="false" default-unit="seconds"/>
        </options>
        <timeline model="sub-linear" active="0" per-unit="60" passive="120" passive-from="duration"/>
        <completion urgency="timed" early="0" late="300" duration="30"/>
    </operation>

    <!-- ===== Shaping and assembly ===== -->

    <operation name="spherify" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1">
        <title>Roll into balls</title>
        <timeline model="per-unit" active="0" per-unit="15" passive="0"/>
    </operation>

    <operation name="ball" min-inputs="1" max-inputs="1" min-outputs="1" requires-tools="true"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1">
        <title>Ball</title>
        <timeline model="per-unit" active="30" per-unit="20" passive="0"/>
    </operation>

    <operation name="place-on-sheet" min-inputs="1" max-inputs="2" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1">
        <title>Place on sheet</title>
        <timeline model="per-unit" active="0" per-unit="5" passive="0"/>
    </operation>

    <operation name="place" min-inputs="1" max-inputs="2" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1">
        <title>Place</title>
        <timeline model="per-unit" active="20" per-unit="5" passive="0"/>
    </operation>

    <operation name="brush" min-inputs="2" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="wash" station="counter" tedium="1">
        <title>Brush</title>
        <timeline model="per-unit" active="0" per-unit="5" passive="0"/>
    </operation>

    <operation name="sprinkle" min-inputs="2" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="units" soil="rinse" station="counter" tedium="1">
        <title>Sprinkle</title>
        <timeline model="per-unit" active="0" per-unit="5" passive="0"/>
    </operation>

    <operation name="dust" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Dust</title>
        <timeline model="sub-linear" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="grease" min-inputs="1" max-inputs="1" min-outputs="1" requires-tools="true"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="counter" tedium="1">
        <title>Grease</title>
        <timeline model="per-unit" active="90" per-unit="5" passive="0"/>
    </operation>

    <operation name="line" min-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="none" station="counter" tedium="1">
        <title>Line</title>
        <timeline model="per-unit" active="30" per-unit="40" passive="0"/>
    </operation>

    <operation name="pour" min-inputs="1" max-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Pour</title>
        <timeline model="per-unit" active="20" per-unit="8" passive="0"/>
    </operation>

    <operation name="transfer" min-inputs="1" min-outputs="1" requires-tools="true"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Transfer</title>
        <timeline model="per-unit" active="60" per-unit="2" passive="0"/>
    </operation>

    <operation name="spread" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="counter" tedium="1">
        <title>Spread</title>
        <timeline model="sub-linear" active="0" per-unit="360" passive="0"/>
    </operation>

    <operation name="spoon" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Spoon</title>
        <timeline model="sub-linear" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="cover" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="none" station="counter" tedium="1">
        <title>Cover</title>
        <timeline model="per-unit" active="45" per-unit="2" passive="0"/>
    </operation>

    <operation name="level" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="counter" tedium="1">
        <title>Level</title>
        <timeline model="sub-linear" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="add-on-top" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="counter" tedium="1">
        <title>Add on top</title>
        <timeline model="sub-linear" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="press" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="anywhere" resume-cost="20" soil="rinse" station="counter" tedium="1">
        <title>Press</title>
        <timeline model="sub-linear" active="0" per-unit="120" passive="0"/>
    </operation>

    <operation name="stack" min-inputs="2" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="counter" tedium="1">
        <title>Stack</title>
        <timeline model="per-unit" active="30" per-unit="5" passive="0"/>
    </operation>

    <operation name="decorate" min-inputs="2" min-outputs="1"
               attention="attended" divisible="team" max-people="2" speedup="1.6" preemptible="anywhere" resume-cost="20"
               soil="rinse" station="counter" tedium="1">
        <title>Decorate</title>
        <timeline model="per-unit" active="0" per-unit="180" passive="0"/>
    </operation>

    <!-- ===== Bar ===== -->

    <operation name="fill" min-inputs="1" max-inputs="1" min-outputs="1"
               attention="attended" divisible="units" min-chunk="180" preemptible="anywhere" resume-cost="20" soil="rinse" station="bar" tedium="1">
        <title>Fill</title>
        <timeline model="per-unit" active="30" per-unit="10" passive="0"/>
    </operation>

    <operation name="strain" min-inputs="1" max-inputs="2" min-outputs="1" requires-tools="true"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="bar" tedium="1">
        <title>Strain</title>
        <timeline model="per-unit" active="20" per-unit="10" passive="0"/>
    </operation>

    <operation name="express" min-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="rinse" station="bar" tedium="1">
        <title>Express</title>
        <timeline model="per-unit" active="0" per-unit="30" passive="0"/>
    </operation>

    <!-- ===== Structure, serving and housekeeping ===== -->

    <operation name="batch" min-inputs="1" min-outputs="1"
               attention="attended" divisible="none" preemptible="never" soil="none" station="counter" tedium="1">
        <title>Process in batches</title>
        <timeline model="per-unit" active="0" per-unit="60" passive="0"/>
    </operation>

    <operation name="enjoy" min-inputs="1" max-inputs="1" min-outputs="0" max-outputs="0"
               attention="attended" divisible="none" preemptible="never" soil="none" station="counter" tedium="1">
        <title>Enjoy</title>
        <timeline model="fixed" active="180" passive="0"/>
    </operation>

    <operation name="serve" min-inputs="1" min-outputs="0" max-outputs="0"
               attention="attended" divisible="none" preemptible="never" soil="none" station="counter" tedium="1">
        <title>Serve</title>
        <timeline model="fixed" active="0" passive="0"/>
    </operation>

    <operation name="clean" min-inputs="0" max-inputs="0" min-outputs="0" max-outputs="0"
               attention="attended" divisible="none" preemptible="never" soil="none" station="sink" tedium="1.5">
        <title>Wash up</title>
        <timeline model="fixed" active="60" passive="0"/>
    </operation>

</operations>
`,ug={buns:`<?xml version="1.0" encoding="utf-8" ?>
<recipe xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="recipe.xsd"
        version="2" id="buns">
    <title>Buns</title>
    <serving temperature="hot" hold="10" hold-unit="minutes"/>
    <ingredients>
        <ingredient id="milk">milk<properties>
                <property name="fat-content">
                    <numeric-value number="3" unit="percent"/>
                </property>
            </properties>
        </ingredient>
        <ingredient id="yeast">yeast<properties>
                <property name="type" value="dry"/>
            </properties>
        </ingredient>
        <ingredient id="egg">egg<properties>
                <property name="size" value="medium"/>
            </properties>
        </ingredient>
        <ingredient id="salt">salt<properties>
                <property name="type" value="fine"/>
            </properties>
        </ingredient>
        <ingredient id="sugar">sugar<properties>
                <property name="type" value="white"/>
            </properties>
        </ingredient>
        <ingredient id="pearl-sugar">sugar<properties>
                <property name="type" value="pearl"/>
            </properties>
        </ingredient>
        <ingredient id="cardamom">cardamom<properties>
                <property name="type" value="ground"/>
            </properties>
        </ingredient>
        <ingredient id="flour">white bread flour</ingredient>
        <ingredient id="butter">butter<properties>
                <property name="salt-content">
                    <numeric-value number="11" unit="milligram"/>
                </property>
            </properties>
        </ingredient>
    </ingredients>
    <tools>
        <!-- The dough is about 2.5 l and doubles while raising, so it needs the big bowl. -->
        <tool id="large-bowl">large bowl<properties>
                <property name="capacity">
                    <numeric-value number="8" unit="l"/>
                </property>
            </properties>
        </tool>
        <tool id="bowl">bowl<properties>
                <property name="capacity">
                    <numeric-value number="4" unit="l"/>
                </property>
            </properties>
        </tool>
        <tool id="kitchen-scale">kitchen scale</tool>
        <tool id="fork">fork</tool>
        <tool id="towel">towel</tool>
        <tool id="baking-sheet">baking sheet<properties>
                <property name="capacity">
                    <numeric-value number="16" unit="bun"/>
                </property>
            </properties>
        </tool>
        <tool id="parchment-paper">parchment paper</tool>
        <tool id="pastry-brush">pastry brush</tool>
        <tool id="cooling-rack">cooling rack<properties>
                <property name="capacity">
                    <numeric-value number="32" unit="bun"/>
                </property>
            </properties>
        </tool>
    </tools>
    <tasks>
        <task operation="measure" id="measure-milk">
            <options>
                <option name="amount">
                    <numeric-value number="0.5" unit="l"/>
                </option>
            </options>
            <tools>
                <tool ref="large-bowl" reserved="true"/>
            </tools>
            <inputs>
                <input ref="milk"/>
            </inputs>
            <outputs>
                <output id="milk-for-dough">milk</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-yeast">
            <options>
                <option name="amount">
                    <numeric-value number="50" unit="g"/>
                </option>
            </options>
            <tools>
                <tool ref="kitchen-scale" soil="none"/>
            </tools>
            <inputs>
                <input ref="yeast"/>
            </inputs>
            <outputs>
                <output id="yeast-for-dough">yeast</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-sugar">
            <options>
                <option name="amount">
                    <numeric-value number="100" unit="g"/>
                </option>
            </options>
            <tools>
                <tool ref="kitchen-scale" soil="none"/>
            </tools>
            <inputs>
                <input ref="sugar"/>
            </inputs>
            <outputs>
                <output id="sugar-for-dough">sugar</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-cardamom">
            <options>
                <option name="amount">
                    <numeric-value number="10" unit="g"/>
                </option>
            </options>
            <tools>
                <tool ref="kitchen-scale" soil="none"/>
            </tools>
            <inputs>
                <input ref="cardamom"/>
            </inputs>
            <outputs>
                <output id="cardamom-for-dough">cardamom</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-eggs-for-dough">
            <options>
                <option name="amount">
                    <numeric-value number="2" unit="pieces"/>
                </option>
            </options>
            <inputs>
                <input ref="egg"/>
            </inputs>
            <outputs>
                <output id="eggs-for-dough">eggs</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-flour">
            <options>
                <option name="amount">
                    <numeric-value number="900" unit="g"/>
                </option>
            </options>
            <tools>
                <tool ref="kitchen-scale" soil="none"/>
            </tools>
            <inputs>
                <input ref="flour"/>
            </inputs>
            <outputs>
                <output id="flour-for-dough">flour</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-butter">
            <options>
                <option name="amount">
                    <numeric-value number="200" unit="g"/>
                </option>
            </options>
            <tools>
                <tool ref="kitchen-scale" soil="none"/>
            </tools>
            <inputs>
                <input ref="butter"/>
            </inputs>
            <outputs>
                <output id="butter-for-dough">butter</output>
            </outputs>
        </task>
        <task operation="heat" id="heat-milk">
            <options>
                <option name="temperature">
                    <numeric-value number="30" unit="celsius"/>
                </option>
            </options>
            <tools>
                <tool ref="large-bowl" reserved="true"/>
            </tools>
            <inputs>
                <input ref="milk-for-dough"/>
            </inputs>
            <outputs>
                <output id="warm-milk" hold="10" hold-unit="minutes">warm milk</output>
            </outputs>
            <instructions>
                Heat the <input ref="milk-for-dough"/> in the microwave to hand warm.
            </instructions>
        </task>
        <join id="dissolve-yeast">
            <task operation="crumble" id="crumble-yeast">
                <inputs>
                    <input ref="yeast-for-dough"/>
                </inputs>
                <outputs>
                    <output id="crumbled-yeast">crumbled yeast</output>
                </outputs>
            </task>
            <task operation="incorporate" id="stir-yeast-into-milk">
                <tools>
                    <tool ref="large-bowl" reserved="true"/>
                </tools>
                <inputs>
                    <input ref="warm-milk"/>
                    <input ref="crumbled-yeast"/>
                </inputs>
                <outputs>
                    <output id="milk-and-yeast">milk and yeast</output>
                </outputs>
            </task>
        </join>
        <task operation="incorporate" id="mix-wet-ingredients">
            <tools>
                <tool ref="large-bowl" reserved="true" soil="wash"/>
            </tools>
            <inputs>
                <input ref="milk-and-yeast"/>
                <input ref="eggs-for-dough"/>
                <input ref="sugar-for-dough"/>
                <input ref="cardamom-for-dough"/>
            </inputs>
            <outputs>
                <output id="wet-mix">wet mix</output>
            </outputs>
        </task>
        <task operation="mix-in-steps" id="mix-in-flour">
            <tools>
                <tool ref="large-bowl" reserved="true"/>
            </tools>
            <inputs>
                <input ref="wet-mix"/>
                <input ref="flour-for-dough"/>
            </inputs>
            <outputs>
                <output id="dough-without-butter">dough</output>
            </outputs>
            <instructions>
                Add the <input ref="flour-for-dough"/> to the <input ref="wet-mix"/> about a deciliter at a time,
                mixing until the dough comes together.
            </instructions>
        </task>
        <task operation="incorporate" id="knead-in-butter">
            <tools>
                <tool ref="large-bowl" reserved="true"/>
            </tools>
            <inputs>
                <input ref="dough-without-butter"/>
                <input ref="butter-for-dough"/>
            </inputs>
            <outputs>
                <output id="dough" volume="2.5" volume-unit="l">dough</output>
            </outputs>
        </task>
        <task operation="raise" id="raise-dough">
            <options>
                <option name="duration">
                    <numeric-value number="20" unit="minutes"/>
                </option>
            </options>
            <tools>
                <tool ref="large-bowl" reserved="true"/>
                <tool ref="towel" reserved="true" soil="none"/>
            </tools>
            <inputs>
                <input ref="dough"/>
            </inputs>
            <outputs>
                <output id="raised-dough" hold="15" hold-unit="minutes" volume="5" volume-unit="l">raised dough</output>
            </outputs>
            <instructions>
                Cover the <input ref="dough"/> with a <tool ref="towel" reserved="true" soil="none"/> and let it raise
                in a warm place until doubled in size.
            </instructions>
        </task>
        <task operation="measure" id="measure-egg-for-brushing">
            <options>
                <option name="amount">
                    <numeric-value number="1" unit="pieces"/>
                </option>
            </options>
            <inputs>
                <input ref="egg"/>
            </inputs>
            <outputs>
                <output id="egg-for-brushing">egg</output>
            </outputs>
        </task>
        <task operation="beat" id="beat-egg">
            <tools>
                <tool ref="bowl" reserved="true" soil="wash"/>
                <tool ref="fork" soil="wash"/>
            </tools>
            <inputs>
                <input ref="egg-for-brushing"/>
            </inputs>
            <outputs>
                <output id="beaten-egg" hold="60" hold-unit="minutes">beaten egg</output>
            </outputs>
        </task>
        <task operation="line" id="line-sheets">
            <!-- One task for all sheets; the sheet count (4 at scale 1) does not follow the scale automatically. -->
            <inputs>
                <input ref="parchment-paper"/>
            </inputs>
            <tools>
                <tool ref="baking-sheet" reserved="true"/>
            </tools>
            <outputs>
                <output id="lined-baking-sheet" amount="4" unit="sheet">lined baking sheet</output>
            </outputs>
            <instructions>
                Line the <tool ref="baking-sheet" reserved="true"/> with <input ref="parchment-paper"/>.
            </instructions>
        </task>
        <task operation="split" id="split-dough">
            <options>
                <option name="unit-size">
                    <numeric-value number="30" unit="g"/>
                </option>
            </options>
            <inputs>
                <input ref="raised-dough"/>
            </inputs>
            <outputs>
                <output id="bun-dough" amount="64" unit="bun">dough for one bun</output>
                <tool ref="large-bowl"/>
                <tool ref="towel"/>
            </outputs>
        </task>
        <task operation="spherify" id="roll-buns">
            <inputs>
                <input ref="bun-dough"/>
            </inputs>
            <outputs>
                <output id="dough-ball" amount="64" unit="bun">dough ball</output>
            </outputs>
            <instructions>
                Roll each <input ref="bun-dough"/> into a smooth ball between your palms.
            </instructions>
        </task>
        <task operation="place-on-sheet" id="place-on-sheet">
            <tools>
                <tool ref="baking-sheet" reserved="true"/>
            </tools>
            <inputs>
                <input ref="dough-ball"/>
                <input ref="lined-baking-sheet"/>
            </inputs>
            <outputs>
                <output id="bun-on-sheet" amount="64" unit="bun">bun on sheet</output>
            </outputs>
        </task>
        <task operation="brush" id="brush-buns">
            <tools>
                <tool ref="pastry-brush" soil="wash"/>
            </tools>
            <inputs>
                <input ref="bun-on-sheet"/>
                <input ref="beaten-egg"/>
            </inputs>
            <outputs>
                <output id="brushed-bun" amount="64" unit="bun">brushed bun</output>
            </outputs>
        </task>
        <task operation="sprinkle" id="sprinkle-pearl-sugar">
            <inputs>
                <input ref="brushed-bun"/>
                <input ref="pearl-sugar"/>
            </inputs>
            <outputs>
                <output id="oven-ready-bun" amount="64" unit="bun" hold="30" hold-unit="minutes">oven ready bun</output>
            </outputs>
        </task>
        <task operation="bake-in-oven" id="bake-buns" requires="oven">
            <options>
                <option name="temperature">
                    <numeric-value number="225" unit="celsius"/>
                </option>
                <option name="duration">
                    <numeric-value number="15" unit="minutes"/>
                </option>
            </options>
            <tools>
                <!-- the sheet goes into the oven with the buns: this is what makes the oven rounds derivable -->
                <tool ref="baking-sheet" reserved="true" soil="none"/>
            </tools>
            <inputs>
                <input ref="oven-ready-bun"/>
            </inputs>
            <outputs>
                <output id="baked-bun" amount="64" unit="bun" hold="10" hold-unit="minutes">baked bun</output>
            </outputs>
        </task>
        <task operation="transfer" id="transfer-to-rack">
            <tools>
                <tool ref="cooling-rack" reserved="true" soil="none"/>
            </tools>
            <inputs>
                <input ref="baked-bun"/>
            </inputs>
            <outputs>
                <output id="finished-buns" amount="64" unit="bun" hold="10" hold-unit="minutes" final="true">buns</output>
                <tool ref="baking-sheet"/>
            </outputs>
            <instructions>
                Move the <input ref="baked-bun"/> from the sheet onto a <tool ref="cooling-rack" reserved="true" soil="none"/>.
            </instructions>
        </task>
    </tasks>
</recipe>
`,tiramisu:`<?xml version="1.0" encoding="utf-8"?>
<recipe xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xsi:noNamespaceSchemaLocation="recipe.xsd" version="2" id="tiramisu">
    <title>Simplified Tiramisu (using ready-made ingredients)</title>
    <serving temperature="cold" hold="20" hold-unit="minutes"/>
    <ingredients>
        <ingredient id="ladyfingers">ladyfingers</ingredient>
        <ingredient id="coffee">strong coffee or espresso</ingredient>
        <ingredient id="mascarpone">mascarpone</ingredient>
        <ingredient id="whipped-cream">whipped cream</ingredient>
        <ingredient id="sugar">sugar</ingredient>
        <ingredient id="vanilla-extract">vanilla extract</ingredient>
        <ingredient id="cocoa-powder">cocoa powder</ingredient>
    </ingredients>
    <tools>
        <tool id="mixing-bowl" type="bowl">bowl<properties>
                <property name="capacity">
                    <numeric-value number="4" unit="l"/>
                </property>
            </properties>
        </tool>
        <tool id="spoon">spoon</tool>
        <tool id="shallow-dish">shallow dish</tool>
        <tool id="cup">cup<properties>
                <property name="capacity">
                    <numeric-value number="0.3" unit="l"/>
                </property>
            </properties>
        </tool>
        <tool id="square-dish">square dish</tool>
        <tool id="cover">cover</tool>
        <tool id="kitchen-scale">kitchen scale</tool>
        <tool id="flour-sieve" type="sieve">flour sieve</tool>
        <tool id="plate">plate</tool>
    </tools>
    <tasks>
        <task operation="measure" id="measure-mascarpone">
            <options>
                <option name="amount">
                    <numeric-value number="250" unit="g" />
                </option>
            </options>
            <tools>
                <tool ref="mixing-bowl" reserved="true" soil="wash" />
                <tool ref="kitchen-scale" soil="none" />
            </tools>
            <inputs>
                <input ref="mascarpone" />
            </inputs>
            <outputs>
                <output id="measured-mascarpone">mascarpone</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-sugar">
            <options>
                <option name="amount">
                    <numeric-value number="30" unit="g">converted from volume</numeric-value>
                </option>
            </options>
            <tools>
                <tool ref="cup" reserved="true" soil="none" />
                <tool ref="kitchen-scale" soil="none" />
            </tools>
            <inputs>
                <input ref="sugar" />
            </inputs>
            <outputs>
                <output id="measured-sugar">sugar</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-vanilla">
            <options>
                <option name="amount">
                    <numeric-value number="1" unit="tsp" />
                </option>
            </options>
            <tools>
                <tool ref="cup" reserved="true" soil="none" />
            </tools>
            <inputs>
                <input ref="vanilla-extract" />
            </inputs>
            <outputs>
                <output id="measured-vanilla">vanilla extract</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-coffee">
            <options>
                <option name="amount">
                    <numeric-value number="250" unit="ml">converted from 2 cups</numeric-value>
                </option>
            </options>
            <tools>
                <tool ref="cup" reserved="true" />
            </tools>
            <inputs>
                <input ref="coffee" />
            </inputs>
            <outputs>
                <output id="measured-coffee">coffee</output>
            </outputs>
        </task>
        <task operation="mix" id="mix-cream-base">
            <tools>
                <tool ref="spoon" soil="wash" />
                <tool ref="mixing-bowl" reserved="true" soil="wash" />
            </tools>
            <inputs>
                <input ref="measured-mascarpone" />
                <input ref="measured-sugar" />
                <input ref="measured-vanilla" />
            </inputs>
            <outputs>
                <output id="cream-base">cream base</output>
            </outputs>
        </task>
        <task operation="fold" id="fold-in-cream">
            <tools>
                <tool ref="mixing-bowl" reserved="true" soil="wash" />
                <tool ref="spoon" soil="wash" />
            </tools>
            <inputs>
                <input ref="cream-base" />
                <input ref="whipped-cream" />
            </inputs>
            <outputs>
                <output id="cream-mixture" hold="30" hold-unit="minutes">cream mixture</output>
            </outputs>
        </task>
        <task operation="pour" id="pour-coffee">
            <tools>
                <tool ref="shallow-dish" reserved="true" />
            </tools>
            <inputs>
                <input ref="measured-coffee" />
            </inputs>
            <outputs>
                <output id="coffee-in-dish">coffee dish</output>
            </outputs>
        </task>
        <task operation="soak" id="dip-ladyfingers">
            <options>
                <option name="duration">
                    <numeric-value number="5" unit="seconds" />
                </option>
            </options>
            <instructions>
            Take a <tool ref="plate" reserved="true" />. Soak <input ref="ladyfingers" amount="10" /> in the <input
                    ref="coffee-in-dish" /> for 5 seconds each and place them on the plate.
            </instructions>
            <outputs>
                <output id="dipped-ladyfingers-layer" hold="5" hold-unit="minutes">dipped ladyfingers</output>
                <tool ref="shallow-dish" />
            </outputs>
        </task>
        <task operation="place" id="place-ladyfinger-layer">
            <tools>
                <tool ref="square-dish" reserved="true" />
            </tools>
            <inputs>
                <input ref="dipped-ladyfingers-layer" />
            </inputs>
            <outputs>
                <output id="first-ladyfinger-layer">layer of ladyfingers</output>
                <tool ref="plate" />
            </outputs>
        </task>
        <task operation="spread" id="spread-cream">
            <tools>
                <tool ref="spoon" soil="wash" />
                <tool ref="square-dish" reserved="true" />
            </tools>
            <inputs>
                <input ref="cream-mixture" />
                <input ref="first-ladyfinger-layer" />
            </inputs>
            <outputs>
                <output id="layer-with-cream">cream layer</output>
                <tool ref="mixing-bowl" />
            </outputs>
        </task>
        <task operation="dust" id="dust-cocoa">
            <inputs>
                <input ref="layer-with-cream" />
                <input ref="cocoa-powder" />
            </inputs>
            <tools>
                <tool ref="flour-sieve" soil="none" />
                <tool ref="square-dish" reserved="true" />
            </tools>
            <outputs>
                <output id="dusted-tiramisu">dusted tiramisu</output>
            </outputs>
        </task>
        <task operation="cover" id="cover-tiramisu">
            <inputs>
                <input ref="dusted-tiramisu" />
                <input ref="cover" />
            </inputs>
            <tools>
                <tool ref="cover" reserved="true" soil="none" />
                <tool ref="square-dish" reserved="true" />
            </tools>
            <outputs>
                <output id="covered-tiramisu">covered tiramisu</output>
            </outputs>
        </task>
        <task operation="chill" id="chill-tiramisu">
            <options>
                <option name="duration">
                    <numeric-value number="4" unit="hours" />
                </option>
            </options>
            <inputs>
                <input ref="covered-tiramisu" />
            </inputs>
            <tools>
                <tool ref="square-dish" reserved="true" />
            </tools>
            <outputs>
                <output id="finished-tiramisu" hold="20" hold-unit="minutes" final="true">tiramisu</output>
                <tool ref="cover" />
            </outputs>
        </task>
    </tasks>
</recipe>
`,negroni:`<?xml version="1.0" encoding="utf-8" ?>
<recipe xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="recipe.xsd"
        ref="https://www.tentoonerum.com/cocktails/negroni/" version="2" id="negroni">
    <title>Rum Negroni</title>
    <serving temperature="cold" hold="5" hold-unit="minutes"/>
    <ingredients>
        <ingredient id="rum">white or dark rum</ingredient>
        <ingredient id="campari">Campari</ingredient>
        <ingredient id="sweet-vermouth">sweet Vermouth</ingredient>
        <ingredient id="orange-bitters">orange bitters</ingredient>
        <ingredient id="ice-cubes">ice cubes</ingredient>
        <ingredient id="orange">orange</ingredient>
        <ingredient id="large-ice-cube">large ice cube</ingredient>
    </ingredients>
    <tools>
        <tool id="mixing-glass">mixing glass<properties>
                <property name="capacity">
                    <numeric-value number="2" unit="drink"/>
                </property>
            </properties>
        </tool>
        <tool id="bar-spoon">bar spoon</tool>
        <tool id="strainer">strainer</tool>
        <tool id="rocks-glass">rocks glass<properties>
                <property name="capacity">
                    <numeric-value number="1" unit="drink"/>
                </property>
            </properties>
        </tool>
        <tool id="peeler">peeler</tool>
    </tools>
    <tasks>
        <task operation="fill" id="fill-mixing-glass">
            <instructions>
                Fill the
                <tool ref="mixing-glass" reserved="true"/>
                with
                <input ref="ice-cubes"/>
            </instructions>
            <outputs>
                <output id="filled-mixing-glass" amount="1" unit="drink">mixing glass with ice</output>
            </outputs>
        </task>
        <task operation="peel" id="peel-orange">
            <inputs>
                <input ref="orange"/>
            </inputs>
            <tools>
                <tool ref="peeler"/>
            </tools>
            <outputs>
                <output id="orange-peel" amount="1" unit="drink">strip of orange peel</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-rum">
            <options>
                <option name="amount">
                    <numeric-value number="1" unit="oz"/>
                </option>
            </options>
            <inputs>
                <input ref="rum"/>
            </inputs>
            <outputs>
                <output id="measured-rum">rum</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-campari">
            <options>
                <option name="amount">
                    <numeric-value number="1" unit="oz"/>
                </option>
            </options>
            <inputs>
                <input ref="campari"/>
            </inputs>
            <outputs>
                <output id="measured-campari">Campari</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-vermouth">
            <options>
                <option name="amount">
                    <numeric-value number="1" unit="oz"/>
                </option>
            </options>
            <inputs>
                <input ref="sweet-vermouth"/>
            </inputs>
            <outputs>
                <output id="measured-vermouth">sweet Vermouth</output>
            </outputs>
        </task>
        <task operation="measure" id="measure-bitters">
            <options>
                <option name="amount">
                    <numeric-value number="2" unit="dashes"/>
                </option>
            </options>
            <inputs>
                <input ref="orange-bitters"/>
            </inputs>
            <outputs>
                <output id="measured-bitters">orange bitters</output>
            </outputs>
        </task>
        <task operation="incorporate" id="build-drink">
            <tools>
                <tool ref="mixing-glass" reserved="true"/>
            </tools>
            <inputs>
                <input ref="filled-mixing-glass"/>
                <input ref="measured-rum"/>
                <input ref="measured-campari"/>
                <input ref="measured-vermouth"/>
                <input ref="measured-bitters"/>
            </inputs>
            <outputs>
                <output id="ingredients-in-mixing-glass" amount="1" unit="drink">ingredients in mixing glass</output>
            </outputs>
            <instructions>
                Add the <input ref="measured-rum"/>, <input ref="measured-campari"/>, <input ref="measured-vermouth"/>
                and <input ref="measured-bitters"/> to the <input ref="filled-mixing-glass"/>.
            </instructions>
        </task>
        <task operation="stir" id="stir-drink">
            <tools>
                <tool ref="bar-spoon"/>
                <tool ref="mixing-glass" reserved="true"/>
            </tools>
            <inputs>
                <input ref="ingredients-in-mixing-glass"/>
            </inputs>
            <outputs>
                <output id="stirred-negroni" amount="1" unit="drink" hold="5" hold-unit="minutes">stirred negroni</output>
            </outputs>
        </task>
        <task operation="strain" id="strain-into-glass">
            <instructions>
                Strain
                <input ref="stirred-negroni"/>
                into a
                <tool ref="rocks-glass" reserved="true"/>
                over a
                <input ref="large-ice-cube"/>
                using a
                <tool ref="strainer"/>
            </instructions>
            <outputs>
                <output id="strained-negroni" amount="1" unit="drink">negroni in glass</output>
                <tool ref="mixing-glass"/>
            </outputs>
        </task>
        <task operation="express" id="express-peel">
            <instructions>
                Express oils from the
                <input ref="orange-peel"/>
                over the
                <input ref="strained-negroni"/>
            </instructions>
            <outputs>
                <output id="expressed-negroni" amount="1" unit="drink">negroni with expressed oils</output>
            </outputs>
        </task>
        <task operation="decorate" id="garnish">
            <instructions>
                Garnish the
                <input ref="expressed-negroni"/>
                with the
                <input ref="orange-peel"/>
            </instructions>
            <outputs>
                <output id="finished-negroni" amount="1" unit="drink" hold="5" hold-unit="minutes" final="true">Rum Negroni</output>
            </outputs>
        </task>
    </tasks>
</recipe>
`,"tomato-soup":`<?xml version="1.0" encoding="utf-8" ?>
<recipe xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="recipe.xsd"
        version="2" id="tomato-soup">
    <title>Tomato soup</title>
    <serving temperature="hot" hold="10" hold-unit="minutes"/>
    <ingredients>
        <ingredient id="onion">onion</ingredient>
        <ingredient id="garlic">garlic</ingredient>
        <ingredient id="olive-oil">olive oil</ingredient>
        <ingredient id="canned-tomatoes">canned chopped tomatoes</ingredient>
        <ingredient id="stock">vegetable stock</ingredient>
        <ingredient id="salt">salt</ingredient>
        <ingredient id="black-pepper">black pepper</ingredient>
    </ingredients>
    <tools>
        <tool id="knife">knife</tool>
        <tool id="plate">plate</tool>
        <!-- Not in the default inventory: the scheduler reports TOOL_NOT_IN_INVENTORY for these until the kitchen declares them. -->
        <tool id="pot">pot<properties>
                <property name="capacity">
                    <numeric-value number="3" unit="l"/>
                </property>
            </properties>
        </tool>
        <tool id="blender">immersion blender</tool>
        <tool id="spoon">spoon</tool>
        <tool id="bowl">bowl<properties>
                <property name="capacity">
                    <numeric-value number="1" unit="bowl"/>
                </property>
            </properties>
        </tool>
    </tools>
    <tasks>
        <task operation="slice" id="slice-onion" requires="knife">
            <options>
                <option name="parts">
                    <numeric-value number="10"/>
                </option>
            </options>
            <inputs>
                <input ref="onion"/>
            </inputs>
            <tools>
                <tool ref="knife" soil="rinse"/>
                <tool ref="plate" reserved="true"/>
            </tools>
            <outputs>
                <output id="sliced-onion">sliced onion</output>
            </outputs>
            <instructions>
                Peel and finely slice the <input ref="onion"/> with a <tool ref="knife" soil="rinse"/> and put it on a
                <tool ref="plate" reserved="true"/>.
            </instructions>
        </task>
        <task operation="slice" id="slice-garlic" requires="knife">
            <options>
                <option name="parts">
                    <numeric-value number="6"/>
                </option>
            </options>
            <inputs>
                <input ref="garlic"/>
            </inputs>
            <tools>
                <tool ref="knife" soil="rinse"/>
                <tool ref="plate" reserved="true"/>
            </tools>
            <outputs>
                <output id="sliced-garlic">sliced garlic</output>
            </outputs>
            <instructions>
                Peel and thinly slice the <input ref="garlic"/> with a <tool ref="knife" soil="rinse"/> and put it on a
                <tool ref="plate" reserved="true"/>.
            </instructions>
        </task>
        <task operation="incorporate" id="add-aromatics-to-pot">
            <inputs>
                <input ref="olive-oil"/>
                <input ref="sliced-onion"/>
                <input ref="sliced-garlic"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
            </tools>
            <outputs>
                <output id="aromatics-in-pot">onion and garlic in oil</output>
                <tool ref="plate"/>
            </outputs>
            <instructions>
                Put the <input ref="olive-oil"/>, <input ref="sliced-onion"/> and <input ref="sliced-garlic"/> into a
                <tool ref="pot" reserved="true"/>.
            </instructions>
        </task>
        <task operation="soften" id="sweat-aromatics" requires="hot-pan">
            <inputs>
                <input ref="aromatics-in-pot"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
                <tool ref="spoon"/>
            </tools>
            <outputs>
                <output id="softened-aromatics" hold="10" hold-unit="minutes">softened onion and garlic</output>
            </outputs>
            <instructions>
                Sweat the <input ref="aromatics-in-pot"/> on the hob over medium heat, stirring with a
                <tool ref="spoon"/>, until the onion is soft and translucent.
            </instructions>
        </task>
        <task operation="incorporate" id="add-tomatoes-and-stock">
            <inputs>
                <input ref="softened-aromatics"/>
                <input ref="canned-tomatoes"/>
                <input ref="stock"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
            </tools>
            <outputs>
                <output id="soup-base">soup base</output>
            </outputs>
            <instructions>
                Pour the <input ref="canned-tomatoes"/> and the <input ref="stock"/> over the
                <input ref="softened-aromatics"/> in the pot.
            </instructions>
        </task>
        <task operation="boil" id="simmer-soup" requires="hot-pan">
            <options>
                <option name="duration">
                    <numeric-value number="20" unit="minutes"/>
                </option>
            </options>
            <inputs>
                <input ref="soup-base"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
            </tools>
            <outputs>
                <output id="simmered-soup">simmered soup</output>
            </outputs>
            <instructions>
                Bring the <input ref="soup-base"/> to the boil, then simmer for
                <option name="duration"><numeric-value number="20" unit="minutes"/></option>,
                stirring now and then so it does not catch.
            </instructions>
        </task>
        <task operation="mix" id="blend-soup">
            <inputs>
                <input ref="simmered-soup"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
                <tool ref="blender" soil="wash"/>
            </tools>
            <outputs>
                <output id="blended-soup">blended soup</output>
            </outputs>
            <instructions>
                Blend the <input ref="simmered-soup"/> in the pot with the <tool ref="blender" soil="wash"/> until smooth.
            </instructions>
        </task>
        <task operation="sprinkle" id="season-soup">
            <inputs>
                <input ref="blended-soup"/>
                <input ref="salt"/>
                <input ref="black-pepper"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
                <tool ref="spoon"/>
            </tools>
            <outputs>
                <output id="seasoned-soup">seasoned soup</output>
            </outputs>
            <instructions>
                Season the <input ref="blended-soup"/> with <input ref="salt"/> and <input ref="black-pepper"/>
                to taste.
            </instructions>
        </task>
        <task operation="split" id="portion-soup">
            <options>
                <option name="parts">
                    <numeric-value number="4"/>
                </option>
            </options>
            <inputs>
                <input ref="seasoned-soup"/>
            </inputs>
            <tools>
                <tool ref="pot" reserved="true"/>
            </tools>
            <outputs>
                <output id="soup-portion" amount="4" unit="bowl">portion of soup</output>
            </outputs>
        </task>
        <task operation="pour" id="ladle-into-bowls">
            <inputs>
                <input ref="soup-portion"/>
            </inputs>
            <tools>
                <tool ref="bowl" reserved="true"/>
                <tool ref="spoon"/>
            </tools>
            <outputs>
                <output id="tomato-soup-in-bowl" amount="4" unit="bowl" hold="10" hold-unit="minutes" final="true">tomato soup</output>
                <tool ref="pot"/>
            </outputs>
            <instructions>
                Ladle each <input ref="soup-portion"/> into a <tool ref="bowl" reserved="true"/>.
            </instructions>
        </task>
    </tasks>
</recipe>
`},dg=[{id:`buns`,title:`Buns`},{id:`tiramisu`,title:`Simplified Tiramisu (using ready-made ingredients)`},{id:`negroni`,title:`Rum Negroni`},{id:`tomato-soup`,title:`Tomato soup`}],fg=new Date(2026,9,11,0,0,0,0).getTime(),pg=[`18:00`,`18:10`,`18:20`,`18:30`,`18:40`,`18:50`],mg=[`buns`,`tiramisu`],hg=[`Ada`,`Bea`,`Cal`,`Dee`,`Eli`],gg=[1,10,60,300],_g=[`shared`,`dedicated`,`deferred`],e_=100,t_=()=>({from:`bundled`,recipes:dg,xml:ug,operationsXml:lg,inventory:_n()});async function n_(e){let t=await fetch(`${e}`);if(!t.ok)throw Error(`${e}: ${t.status}`);return t}async function r_(e){if(e)return t_();try{let e=await(await n_(`/api/recipes`)).json(),t=await(await n_(`/api/operations`)).text(),n=await(await n_(`/api/inventory/default`)).json(),r={};for(let t of e)r[t.id]=await(await n_(`/api/recipes/${encodeURIComponent(t.id)}`)).text();return{from:`server`,recipes:e,xml:r,operationsXml:t,inventory:n}}catch(e){return{...t_(),error:e.message}}}function i_(e){let t=String(e||``).replace(/^#/,``);if(!/^[a-z0-9,-]+$/i.test(t))return null;let n=t.split(`,`).filter(Boolean);return n.length>0?n:null}function a_({entry:e}){let t=/^replan/.test(e.text),n=/^INTERRUPT/.test(e.text);return U.jsxs(rt,{component:`div`,sx:{fontFamily:`monospace`,fontSize:12,whiteSpace:`pre-wrap`,px:.5,bgcolor:n?`error.light`:t?`info.light`:`transparent`,color:n?`error.contrastText`:t?`info.contrastText`:`text.primary`,fontWeight:n||t?600:400},children:[ce(e.at),` `,e.text]})}function o_({label:e,value:t}){return U.jsxs(rt,{sx:{minWidth:72},children:[U.jsx(C,{variant:`caption`,component:`div`,sx:{color:`text.secondary`},children:e}),U.jsx(C,{variant:`subtitle1`,component:`div`,sx:{fontWeight:600,lineHeight:1.2},children:t})]})}function s_(){let{hash:e}=A(),t=B.useMemo(()=>P(),[]),n=B.useMemo(()=>i_(e),[e]),[r,a]=B.useState(null);B.useEffect(()=>{let e=!1;return r_(t).then(t=>{e||a(t)}),()=>{e=!0}},[t]);let[o,c]=B.useState(n||mg),[u,d]=B.useState({}),[p,v]=B.useState(3),[y,x]=B.useState(hg),[S,E]=B.useState(4),[D,ee]=B.useState(`shared`),[F,se]=B.useState(!1),[le,de]=B.useState(7),[pe,ge]=B.useState(.25),[L,it]=B.useState(null);B.useEffect(()=>{if(!r)return;let e=new Set(r.recipes.map(e=>e.id));c(t=>{let n=t.filter(t=>e.has(t));return n.length>0?n:r.recipes.slice(0,2).map(e=>e.id)})},[r]);let at=(e,t)=>u[e]||pg[t]||pg[pg.length-1],[ot,R]=B.useState(null),z=B.useRef(null),[V,st]=B.useState(null),[H,W]=B.useState(!1),[ct,lt]=B.useState(10),[dt,ft]=B.useState(null),G=B.useCallback(e=>{let t=z.current;st({clock:e.clock,plan:e.state.plan,entries:e.entries.slice(-40),metrics:e.metrics,done:e.done,counters:t?t.counters:{replans:0,interrupts:0,events:0}})},[]),pt=B.useCallback(e=>{let t=og({session:{...e.session,startTime:e.plan.startTime},catalogue:e.catalogue,graph:e.graph,seed:e.seed,speedNoise:e.noise,lateStartProbability:.1});z.current=t,W(!1),ft(null),G(t.step(0))},[G]),mt=()=>{if(r&&o.length!==0){W(!1),it(null);try{let e=Object.fromEntries(o.map(e=>[e,r.xml[e]])),t=Math.min(5,Math.max(2,p)),n=y.slice(0,t).map((e,n)=>({id:n===0?`0`:`p${n+1}`,name:e||hg[n],speed:1,role:D===`dedicated`&&n===t-1?`cleaner`:`cook`})),i={id:`demo`,startTime:null,now:null,dishes:o.map((e,t)=>({id:e,recipeId:e,scale:1,serveTime:M(at(e,t),fg),earlyTolerance:0,lateTolerance:3e5})),participants:n,inventory:er(r.inventory||_n(),{tools:[{type:`baking-sheet`,count:S}]}),policy:{seed:Number(le)||0,cleaning:D,miseEnPlace:F}},a=cg({recipes:e,operationsXml:r.operationsXml,session:i,DOMParser:window.DOMParser,planOptions:{mode:`offline`,status:`draft`}}),s={id:`demo`,participants:n,dishes:a.session.dishes.map(e=>({...e,title:e.recipe?.title||e.recipeId}))},c={session:a.session,viewSession:s,catalogue:a.catalogue,graph:a.graph,plan:a.plan,seed:Number(le)||0,noise:pe};R(c),pt(c)}catch(e){it(e.message||String(e)),R(null),z.current=null,st(null)}}},gt=()=>{let e=z.current;e&&G(e.step(e.tick))},_t=()=>{W(!1);let e=z.current;e&&G(e.step(0))},nn=()=>{ot&&pt(ot)};B.useEffect(()=>{if(!H)return;let e=z.current;if(!e)return;let t=performance.now(),n=0,r=null,i=a=>{let o=Math.min(1e3,Math.max(0,a-t))*ct;t=a;let s=e.step(o);s.done?(G(s),W(!1)):(a-n>=e_&&(n=a,G(s)),r=requestAnimationFrame(i))};return r=requestAnimationFrame(i),()=>cancelAnimationFrame(r)},[H,ct,G]);let rn=B.useRef(null),an=V?.entries;B.useEffect(()=>{let e=rn.current;e&&(e.scrollTop=e.scrollHeight)},[an]);let on=r?.recipes||[],sn=ot?.viewSession||null,K=dt&&V?V.plan.lanes.flatMap(e=>e.items.map(t=>({...t,participantId:e.participantId}))).find(e=>e.uuid===dt):null;return U.jsxs(f,{theme:te,children:[U.jsx(re,{}),U.jsx(m,{sx:{minHeight:`100vh`,py:2},children:U.jsxs(j,{spacing:2,children:[U.jsxs(j,{direction:`row`,spacing:1,sx:{alignItems:`center`},children:[U.jsx(O,{color:`primary`}),U.jsx(C,{variant:`h5`,component:`h1`,children:`Scheduler demo`}),r&&U.jsx(T,{size:`small`,variant:`outlined`,label:r.from===`server`?`recipes from server`:`bundled recipes`})]}),U.jsx(C,{variant:`body2`,sx:{color:`text.secondary`},children:`Simulated participants cook several dishes at once. The plan is computed in your browser and re-planned live as the simulated cooks run early, late or get interrupted by timers.`}),r?.error&&U.jsxs(l,{severity:`info`,children:[`Server not reachable (`,r.error,`); using the bundled recipes.`]}),L&&U.jsx(l,{severity:`error`,onClose:()=>it(null),children:L}),U.jsx(_,{children:U.jsxs(h,{children:[U.jsx(C,{variant:`h6`,gutterBottom:!0,children:`Setup`}),r?U.jsxs(j,{spacing:2,children:[U.jsxs(rt,{children:[U.jsx(C,{variant:`subtitle2`,gutterBottom:!0,children:`Recipes`}),U.jsx(j,{direction:`row`,spacing:1,useFlexGap:!0,sx:{flexWrap:`wrap`},children:on.map(e=>{let t=o.includes(e.id);return U.jsx(T,{label:e.title,color:t?`primary`:`default`,variant:t?`filled`:`outlined`,onClick:()=>(e=>c(t=>t.includes(e)?t.filter(t=>t!==e):[...t,e]))(e.id),"data-testid":`recipe-chip-${e.id}`},e.id)})})]}),o.length>0&&U.jsx(j,{direction:`row`,spacing:1,useFlexGap:!0,sx:{flexWrap:`wrap`},children:o.map((e,t)=>U.jsx(et,{size:`small`,type:`time`,label:`Serve ${on.find(t=>t.id===e)?.title||e}`,value:at(e,t),onChange:t=>d(n=>({...n,[e]:t.target.value})),sx:{width:170},slotProps:{inputLabel:{shrink:!0}}},e))}),U.jsxs(j,{direction:`row`,spacing:1,useFlexGap:!0,sx:{flexWrap:`wrap`,alignItems:`center`},children:[U.jsxs(w,{size:`small`,sx:{width:130},children:[U.jsx(g,{id:`demo-count-label`,children:`Participants`}),U.jsx(b,{labelId:`demo-count-label`,label:`Participants`,value:p,onChange:e=>v(Number(e.target.value)),children:[2,3,4,5].map(e=>U.jsx(i,{value:e,children:e},e))})]}),y.slice(0,p).map((e,t)=>U.jsx(et,{size:`small`,label:`Name ${t+1}`,value:e,onChange:e=>x(n=>n.map((n,r)=>r===t?e.target.value:n)),sx:{width:110}},t))]}),U.jsxs(j,{direction:`row`,spacing:2,useFlexGap:!0,sx:{flexWrap:`wrap`,alignItems:`center`},children:[U.jsxs(en,{size:`small`,exclusive:!0,value:S,onChange:(e,t)=>t&&E(t),"aria-label":`baking sheets`,children:[U.jsx(ht,{value:4,children:`4 sheets`}),U.jsx(ht,{value:2,children:`2 sheets`})]}),U.jsxs(w,{size:`small`,sx:{width:140},children:[U.jsx(g,{id:`demo-cleaning-label`,children:`Cleaning`}),U.jsx(b,{labelId:`demo-cleaning-label`,label:`Cleaning`,value:D,onChange:e=>ee(e.target.value),children:_g.map(e=>U.jsx(i,{value:e,children:e},e))})]}),U.jsx(I,{control:U.jsx(nt,{checked:F,onChange:e=>se(e.target.checked)}),label:`Mise en place`,title:`Gather all ingredients and measure everything shelf-stable before cooking; fridge and freezer items are taken out just in time`}),U.jsx(et,{size:`small`,label:`Seed`,type:`number`,value:le,onChange:e=>de(e.target.value),sx:{width:90},slotProps:{htmlInput:{min:0,step:1}}}),U.jsxs(rt,{sx:{width:180,px:1},children:[U.jsxs(C,{variant:`caption`,sx:{color:`text.secondary`},children:[`Speed noise `,Math.round(pe*100),`%`]}),U.jsx(tt,{size:`small`,min:0,max:.6,step:.05,value:pe,onChange:(e,t)=>ge(Number(t)),"aria-label":`speed noise`})]})]}),U.jsx(rt,{children:U.jsx(s,{variant:`contained`,startIcon:U.jsx(O,{}),onClick:mt,disabled:o.length===0,children:`Plan`})})]}):U.jsx(C,{sx:{color:`text.secondary`},children:`Loading recipes…`})]})}),ot&&V&&U.jsx(_,{children:U.jsx(h,{children:U.jsxs(j,{spacing:2,children:[U.jsxs(j,{direction:`row`,spacing:1,useFlexGap:!0,sx:{alignItems:`center`,flexWrap:`wrap`},children:[U.jsx(C,{variant:`h6`,children:`Live`}),U.jsx(T,{size:`small`,color:`primary`,label:ce(V.clock)}),V.done?U.jsx(T,{size:`small`,color:`success`,label:`all done`}):U.jsx(T,{size:`small`,variant:`outlined`,label:H?`playing`:`paused`})]}),U.jsxs(j,{direction:`row`,spacing:1,useFlexGap:!0,sx:{alignItems:`center`,flexWrap:`wrap`},children:[H?U.jsx(s,{variant:`contained`,startIcon:U.jsx(oe,{}),onClick:_t,children:`Pause`}):U.jsx(s,{variant:`contained`,startIcon:U.jsx(_e,{}),onClick:()=>W(!0),disabled:V.done,children:`Play`}),U.jsx(s,{variant:`outlined`,startIcon:U.jsx(tn,{}),onClick:gt,disabled:H||V.done,children:`Step`}),U.jsx(s,{variant:`outlined`,startIcon:U.jsx(ie,{}),onClick:nn,children:`Reset`}),U.jsx(ut,{size:`small`,"aria-label":`speed`,children:gg.map(e=>U.jsxs(s,{variant:e===ct?`contained`:`outlined`,onClick:()=>lt(e),children:[e,`×`]},e))})]}),U.jsx(rt,{sx:{mx:-1},children:U.jsx(k,{plan:V.plan,session:sn,ownParticipantId:null,selectedUuid:dt,onSelect:e=>ft(e.uuid),fixed:!1,now:V.clock})}),U.jsxs(j,{direction:`row`,spacing:2,useFlexGap:!0,sx:{flexWrap:`wrap`},children:[U.jsx(o_,{label:`replans`,value:V.counters.replans}),U.jsx(o_,{label:`interrupts`,value:V.counters.interrupts}),U.jsx(o_,{label:`events`,value:V.counters.events}),U.jsx(o_,{label:`fairness`,value:V.metrics.fairness===null?`—`:`${Math.round(V.metrics.fairness*100)}%`}),U.jsx(o_,{label:`blocked`,value:me(V.metrics.blockedSeconds)}),U.jsx(o_,{label:`lopsided idle`,value:me(V.metrics.idleLopsided)})]}),U.jsxs(rt,{children:[U.jsx(C,{variant:`subtitle2`,gutterBottom:!0,children:`Dish status`}),U.jsx(j,{spacing:.5,children:(V.plan.dishes||[]).map(e=>U.jsxs(j,{direction:`row`,spacing:1,useFlexGap:!0,sx:{alignItems:`center`,flexWrap:`wrap`},children:[U.jsx(C,{sx:{minWidth:100,fontWeight:500},children:ue(sn,e.dishId)}),U.jsxs(C,{variant:`body2`,children:[`target `,ce(e.serveTarget),` · planned `,ce(e.plannedServe)]}),U.jsx(ne,{late:function(e,t){return e?.lateness?.[t.dishId]??(t.plannedServe-t.serveTarget)/1e3}(V.metrics,e)})]},e.dishId))})]}),U.jsxs(rt,{children:[U.jsx(C,{variant:`subtitle2`,gutterBottom:!0,children:`Participants`}),U.jsx(j,{spacing:1.5,children:V.plan.lanes.map(e=>{let t=N(e);return U.jsxs(rt,{children:[U.jsxs(C,{variant:`caption`,sx:{color:`text.secondary`},children:[ae(sn,e.participantId),` ·`,` `,t?t.status===`started`||t.status===`paused`?`now`:`next`:`finished`]}),t?U.jsx(he,{item:t,session:sn,ownParticipantId:null,laneParticipantId:e.participantId,isCurrent:t.status===`started`,expanded:!0,readOnly:!0,now:V.clock}):U.jsx(C,{variant:`body2`,children:`All tasks done.`})]},e.participantId)})})]}),K&&U.jsxs(rt,{children:[U.jsx(C,{variant:`subtitle2`,gutterBottom:!0,children:`Selected item`}),U.jsx(he,{item:K,session:sn,ownParticipantId:null,laneParticipantId:K.participantId,expanded:!0,readOnly:!0,now:V.clock})]}),U.jsxs(rt,{children:[U.jsx(C,{variant:`subtitle2`,gutterBottom:!0,children:`Event log`}),U.jsx(rt,{ref:rn,"data-testid":`demo-log`,sx:{maxHeight:260,overflowY:`auto`,bgcolor:`grey.50`,border:`1px solid`,borderColor:`divider`,borderRadius:1,p:.5},children:V.entries.length===0?U.jsx(C,{variant:`body2`,sx:{color:`text.secondary`,px:.5},children:`Press Play or Step.`}):V.entries.map((e,t)=>U.jsx(a_,{entry:e},`${e.at}-${t}`))})]})]})})}),ot&&U.jsx(fe,{plan:ot.plan,session:sn,ownParticipantId:null,selectedUuid:dt,onSelect:e=>ft(e.uuid),now:V?.clock??null})]})})]})}export{s_ as default,i_ as recipesFromHash};
//# sourceMappingURL=DemoPage-DdUXWU9w.js.map