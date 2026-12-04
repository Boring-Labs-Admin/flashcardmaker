import { Check } from 'lucide-react';
import { PLANS, ANONYMOUS_MAX_CARDS, FREE_AI_CARD_ALLOWANCE, MAX_CARDS_PER_DECK } from '@/lib/plans';

export default function ComparisonTable() {
  return (
    <div className="compare-table-wrap">
      <table className="compare-table">
        <thead>
          <tr>
            <th></th>
            <th>Anonymous</th>
            <th>Free account</th>
            <th className="plus-col">Plus</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>AI-generated cards</td>
            <td>Daily limit</td>
            <td>{FREE_AI_CARD_ALLOWANCE} in total</td>
            <td className="plus-col">Unlimited</td>
          </tr>
          <tr>
            <td>AI cards at a time</td>
            <td>Up to {ANONYMOUS_MAX_CARDS}</td>
            <td>Up to {MAX_CARDS_PER_DECK}</td>
            <td className="plus-col">Up to {MAX_CARDS_PER_DECK}</td>
          </tr>
          <tr>
            <td>Character input</td>
            <td>{PLANS.free.charLimit.toLocaleString()}</td>
            <td>{PLANS.free.charLimit.toLocaleString()}</td>
            <td className="plus-col">{PLANS.plus.charLimit.toLocaleString()}</td>
          </tr>
          <tr>
            <td>Files per generation</td>
            <td>{PLANS.free.fileLimit}</td>
            <td>{PLANS.free.fileLimit}</td>
            <td className="plus-col">{PLANS.plus.fileLimit}</td>
          </tr>
          <tr>
            <td>AI topic generation</td>
            <td>—</td>
            <td>—</td>
            <td className="plus-col"><Check size={16} strokeWidth={2.5} /></td>
          </tr>
          <tr>
            <td>Save · study · PDF export</td>
            <td>—</td>
            <td><Check size={16} strokeWidth={2.5} /></td>
            <td className="plus-col"><Check size={16} strokeWidth={2.5} /></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
