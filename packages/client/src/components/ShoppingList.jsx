import { Box, List, ListItem, Typography } from '@mui/material'

export default function ShoppingList({ shoppingList }) {
  const items = shoppingList || []
  return (
    <Box sx={{
      paddingBottom: 9
    }}>
      {items.length === 0 ? (
        <Typography
          sx={{
            color: 'text.secondary',
            p: 2
          }}>
          The shopping list appears once the plan is ready.
        </Typography>
      ) : (
        <List>
          {items.map(({ name, amount, unit }, i) => (
            <ListItem key={`${name}-${i}`}>
              {amount} {unit} {name}
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  )
}
