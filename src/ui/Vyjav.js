import belle from '../assets/menu/belle.webp';
import gadin from '../assets/menu/gadin.webp';
import mussuh from '../assets/menu/mussuh.webp';
import pirri from '../assets/menu/pirri.webp';
import './vyjav.css';

const POSTAVY = { belle, gadin, mussuh };

/** Maľovaná scéna za výberom hrdinu: nádvorie, vybraný hrdina a Pirri. */
export const vyjav = (id) => `<div class="vyjav" aria-hidden="true"><img class="vyjav-hrdina" src="${POSTAVY[id]}" alt=""><img class="vyjav-pirri" src="${pirri}" alt=""></div>`;
